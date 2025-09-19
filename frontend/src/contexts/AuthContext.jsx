import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Chargement initial depuis localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('testflow_user');
    const savedToken = localStorage.getItem('testflow_access_token');
    if (savedUser && savedToken) {
      // Vérifier si le token n'est pas expiré
      if (isTokenValid(savedToken)) {
        setUser(JSON.parse(savedUser));
      } else {
        // Token expiré, essayer de le rafraîchir
        attemptTokenRefresh();
      }
    }
    setLoading(false);
  }, []);

  // Fonction pour vérifier si un token JWT est valide (pas expiré)
  const isTokenValid = (token) => {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const now = Date.now() / 1000;
      return payload.exp > now;
    } catch (error) {
      console.error('Error parsing token:', error);
      return false;
    }
  };

  // Fonction pour tenter de rafraîchir le token
  const attemptTokenRefresh = async () => {
    const refreshToken = localStorage.getItem('testflow_refresh_token');
    if (!refreshToken) {
      logout();
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/token/refresh/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh: refreshToken })
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('testflow_access_token', data.access);
        if (data.refresh) {
          localStorage.setItem('testflow_refresh_token', data.refresh);
        }
        // Ne pas changer l'état user ici, il sera maintenu
      } else {
        logout();
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      logout();
    }
  };

  // 🔐 Fonction de connexion
  const login = async (email, password) => {
    try {
      console.log('Attempting login with:', { email, password }); // Debug
      
      const response = await fetch('http://localhost:8000/api/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      }).catch(err => {
        console.error('Network error during login:', err);
        throw new Error('Impossible de se connecter au serveur. Vérifiez que le backend est en cours d\'exécution.');
      });

      const data = await response.json();
      console.log('Login response:', data); // Debug

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed');
      }

      setUser(data.user);
      localStorage.setItem('testflow_user', JSON.stringify(data.user));
      localStorage.setItem('testflow_access_token', data.access);
      localStorage.setItem('testflow_refresh_token', data.refresh);
      
      return data.user;
    } catch (error) {
      console.error('Login error:', error);
      throw new Error(error.message || 'Erreur de connexion');
    }
  };

  // 📝 Fonction d'inscription
  const register = async (email, password) => {
    try {
      console.log('Attempting register with:', { email, password }); // Debug
      
      const response = await fetch('http://localhost:8000/api/register/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      }).catch(err => {
        console.error('Network error during registration:', err);
        throw new Error('Impossible de se connecter au serveur. Vérifiez que le backend est en cours d\'exécution.');
      });

      const data = await response.json();
      console.log('Register response:', data); // Debug

      if (!response.ok) {
        // Handle validation errors
        if (data.email) throw new Error(`Email: ${data.email[0]}`);
        if (data.password) throw new Error(`Password: ${data.password[0]}`);
        throw new Error(data.detail || 'Registration failed');
      }

      setUser(data.user);
      localStorage.setItem('testflow_user', JSON.stringify(data.user));
      localStorage.setItem('testflow_access_token', data.access);
      localStorage.setItem('testflow_refresh_token', data.refresh);
      
      return data.user;
    } catch (error) {
      console.error('Register error:', error);
      throw new Error(error.message || 'Erreur d\'inscription');
    }
  };

  // 🔓 Déconnexion
  const logout = () => {
    setUser(null);
    localStorage.removeItem('testflow_user');
    localStorage.removeItem('testflow_access_token');
    localStorage.removeItem('testflow_refresh_token');
  };

  const value = {
    user,
    login,
    register,
    logout,
    loading,
    isTokenValid,
    attemptTokenRefresh
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}