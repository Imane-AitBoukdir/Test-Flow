// API utility functions with token management
const API_BASE_URL = 'http://localhost:8000/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Function to get tokens from localStorage
const getTokens = () => {
  return {
    access: localStorage.getItem('testflow_access_token'),
    refresh: localStorage.getItem('testflow_refresh_token')
  };
};

// Function to refresh access token
const refreshToken = async () => {
  const { refresh } = getTokens();
  
  if (!refresh) {
    throw new ApiError('No refresh token available', 401);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh })
    });

    if (!response.ok) {
      throw new ApiError('Failed to refresh token', response.status);
    }

    const data = await response.json();
    
    // Update tokens in localStorage
    localStorage.setItem('testflow_access_token', data.access);
    if (data.refresh) {
      localStorage.setItem('testflow_refresh_token', data.refresh);
    }

    return data.access;
  } catch (error) {
    // If refresh fails, clear all tokens and redirect to login
    localStorage.removeItem('testflow_user');
    localStorage.removeItem('testflow_access_token');
    localStorage.removeItem('testflow_refresh_token');
    window.location.href = '/login';
    throw error;
  }
};

// Main API call function with automatic token refresh
export const apiCall = async (endpoint, options = {}) => {
  const { access } = getTokens();
  
  if (!access) {
    throw new ApiError('No access token available', 401);
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${access}`,
      ...options.headers
    },
    ...options
  };

  let response = await fetch(url, defaultOptions);

  // If we get 401, try to refresh token and retry
  if (response.status === 401) {
    console.log('Token expired, attempting refresh...');
    
    try {
      const newAccessToken = await refreshToken();
      
      // Retry the original request with new token
      const retryOptions = {
        ...defaultOptions,
        headers: {
          ...defaultOptions.headers,
          'Authorization': `Bearer ${newAccessToken}`
        }
      };
      
      response = await fetch(url, retryOptions);
    } catch (refreshError) {
      throw new ApiError('Authentication failed', 401);
    }
  }

  // Handle response
  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorData.message || errorMessage;
      console.error('Fetch error from ' + url + ':', errorData);
    } catch (e) {
      console.error('Failed to parse error response');
    }
    throw new ApiError(errorMessage, response.status);
  }

  // Return response data
  try {
    return await response.json();
  } catch (e) {
    // If response is not JSON, return text
    return await response.text();
  }
};

// Specific API functions
export const testApi = {
  // Get all test files
  getFiles: () => apiCall('/tests/files/'),
  
  // Upload test file
  uploadFile: (formData) => apiCall('/tests/files/', {
    method: 'POST',
    headers: {}, // Let browser set Content-Type for FormData
    body: formData
  }),
  
  // Execute test
  executeTest: (fileId) => apiCall(`/tests/files/${fileId}/execute/`, {
    method: 'POST'
  }),
  
  // Get execution status
  getExecution: (executionId) => apiCall(`/tests/executions/${executionId}/`),
  
  // Get execution history
  getExecutionHistory: () => apiCall('/tests/executions/history/'),
  
  // Delete test file
  deleteFile: (fileId) => apiCall(`/tests/files/${fileId}/`, {
    method: 'DELETE'
  }),
  
  // Delete test execution
  deleteTestExecution: (executionId) => apiCall(`/tests/executions/${executionId}/`, {
    method: 'DELETE'
  }),
  
  // Get statistics
  getStatistics: () => apiCall('/tests/statistics/')
};

export default apiCall;
