import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/use-toast';
import { testApi } from '@/lib/api';
import {
  Upload,
  File,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';

const FileUpload = ({ onUploadSuccess }) => {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    file_type: 'custom',
    description: ''
  });

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Vérifier l'extension du fichier
    const allowedExtensions = ['.py', '.js', '.json', '.yml', '.yaml', '.txt'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!allowedExtensions.includes(fileExtension)) {
      toast({
        title: "Fichier non supporté",
        description: `Les extensions autorisées sont: ${allowedExtensions.join(', ')}`,
        variant: "destructive"
      });
      return;
    }

    // Vérifier la taille (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Fichier trop volumineux",
        description: "La taille maximale autorisée est de 10MB",
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);

    // Auto-remplir le nom si vide
    if (!formData.name) {
      setFormData(prev => ({
        ...prev,
        name: file.name.replace(/\.[^/.]+$/, "") // Enlever l'extension
      }));
    }

    // Auto-détecter le type de fichier
    let detectedType = 'custom';
    if (file.name.toLowerCase().includes('selenium') || file.name.toLowerCase().includes('webdriver')) {
      detectedType = 'selenium';
    } else if (file.name.toLowerCase().includes('api') || file.name.toLowerCase().includes('rest')) {
      detectedType = 'api';
    } else if (file.name.toLowerCase().includes('performance') || file.name.toLowerCase().includes('load')) {
      detectedType = 'performance';
    } else if (file.name.toLowerCase().includes('unit') || file.name.toLowerCase().includes('test')) {
      detectedType = 'unit';
    }

    setFormData(prev => ({
      ...prev,
      file_type: detectedType
    }));
  };

  const uploadFile = async () => {
    if (!selectedFile) {
      toast({
        title: "Aucun fichier sélectionné",
        description: "Veuillez sélectionner un fichier à uploader",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('file', selectedFile);
      formDataToSend.append('name', formData.name || selectedFile.name.replace(/\.[^/.]+$/, ""));
      formDataToSend.append('file_type', formData.file_type);
      formDataToSend.append('description', formData.description);

      const result = await testApi.uploadFile(formDataToSend);
      
      setUploadedFiles(prev => [...prev, {
        id: result.id,
        name: result.name,
        status: 'success',
        file_type: result.file_type,
        size: selectedFile.size
      }]);

      toast({
        title: "Fichier uploadé avec succès !",
        description: `${result.name} a été ajouté à vos tests`,
      });

      // Reset form
      setSelectedFile(null);
      setFormData({
        name: '',
        file_type: 'custom',
        description: ''
      });

      // Reset file input
      const fileInput = document.getElementById('file-input');
      if (fileInput) fileInput.value = '';

      // Callback pour informer le parent
      if (onUploadSuccess) {
        onUploadSuccess(result);
      }

    } catch (error) {
      toast({
        title: "Erreur d'upload",
        description: error.message,
        variant: "destructive"
      });
      
      setUploadedFiles(prev => [...prev, {
        name: selectedFile.name,
        status: 'error',
        error: error.message
      }]);
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = (index) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileTypeColor = (type) => {
    const colors = {
      selenium: 'bg-blue-500/20 text-blue-400',
      api: 'bg-green-500/20 text-green-400',
      performance: 'bg-purple-500/20 text-purple-400',
      unit: 'bg-orange-500/20 text-orange-400',
      custom: 'bg-gray-500/20 text-gray-400'
    };
    return colors[type] || colors.custom;
  };

  return (
    <div className="space-y-6">
      {/* Zone de drop */}
      <Card className="bg-black/20 backdrop-blur-xl border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload de Fichier de Test
          </CardTitle>
          <CardDescription className="text-gray-400">
            Glissez-déposez vos fichiers de test ou cliquez pour sélectionner
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Formulaire */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <Label htmlFor="name" className="text-white">Nom du test</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ex: Test de connexion"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div>
              <Label htmlFor="file_type" className="text-white">Type de test</Label>
              <select
                id="file_type"
                value={formData.file_type}
                onChange={(e) => setFormData(prev => ({ ...prev, file_type: e.target.value }))}
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white"
              >
                <option value="selenium">Test Selenium</option>
                <option value="api">Test API</option>
                <option value="performance">Test Performance</option>
                <option value="unit">Test Unitaire</option>
                <option value="custom">Test Personnalisé</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="description" className="text-white">Description (optionnel)</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Description du test..."
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
          </div>

          {/* Zone d'upload */}
          <div className="border-2 border-dashed rounded-lg p-8 text-center border-white/20 hover:border-white/40 hover:bg-white/5 transition-colors">
            <div className="flex flex-col items-center">
              <Upload className="h-12 w-12 text-gray-400 mb-4" />
              <p className="text-white text-lg font-medium mb-2">
                Sélectionnez un fichier de test
              </p>
              <p className="text-gray-400 text-sm mb-4">
                Formats supportés: .py, .js, .json, .yml, .yaml, .txt (max 10MB)
              </p>
              <input
                id="file-input"
                type="file"
                accept=".py,.js,.json,.yml,.yaml,.txt"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button 
                onClick={() => document.getElementById('file-input').click()}
                variant="outline" 
                className="border-white/20 text-white hover:bg-white/5"
                disabled={isUploading}
              >
                <Upload className="h-4 w-4 mr-2" />
                Choisir un fichier
              </Button>
              
              {selectedFile && (
                <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-blue-400 text-sm">
                    📁 {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Bouton d'upload */}
          {selectedFile && (
            <div className="mt-4">
              <Button
                onClick={uploadFile}
                disabled={isUploading || !formData.name}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                size="lg"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Upload en cours...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Uploader le fichier
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Liste des fichiers uploadés */}
      {uploadedFiles.length > 0 && (
        <Card className="bg-black/20 backdrop-blur-xl border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Fichiers Uploadés</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {uploadedFiles.map((file, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <File className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="text-white font-medium">{file.name}</p>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs ${getFileTypeColor(file.file_type)}`}>
                          {file.file_type}
                        </span>
                        {file.size && (
                          <span className="text-gray-400 text-xs">
                            {(file.size / 1024).toFixed(1)} KB
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {file.status === 'success' && (
                      <CheckCircle className="h-5 w-5 text-green-400" />
                    )}
                    {file.status === 'error' && (
                      <XCircle className="h-5 w-5 text-red-400" />
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                      className="text-gray-400 hover:text-white"
                    >
                      ×
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FileUpload;
