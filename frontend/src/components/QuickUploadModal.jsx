import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/use-toast';
import { testApi } from '@/lib/api';
import { useDropzone } from 'react-dropzone';
import {
  X,
  Upload,
  AlertTriangle,
  CheckCircle,
  FileText,
  Loader2
} from 'lucide-react';

const QuickUploadModal = ({ isOpen, onClose, testType, onUploadSuccess }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [typeWarning, setTypeWarning] = useState(null);

  const testTypeConfig = {
    selenium: {
      title: 'Test Selenium',
      description: 'Upload d\'un test de navigation web',
      expectedKeywords: ['selenium', 'webdriver', 'browser', 'driver'],
      color: 'blue'
    },
    api: {
      title: 'Test API',
      description: 'Upload d\'un test d\'API REST',
      expectedKeywords: ['api', 'rest', 'request', 'response', 'endpoint'],
      color: 'green'
    },
    performance: {
      title: 'Test Performance',
      description: 'Upload d\'un test de performance/charge',
      expectedKeywords: ['performance', 'load', 'stress', 'benchmark'],
      color: 'purple'
    },
    unit: {
      title: 'Test Unitaire',
      description: 'Upload d\'un test unitaire',
      expectedKeywords: ['unit', 'test', 'assert', 'unittest'],
      color: 'orange'
    }
  };

  const config = testTypeConfig[testType] || testTypeConfig.unit;

  // Fonction pour détecter le type de fichier basé sur le contenu
  const detectFileType = async (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target.result.toLowerCase();
        
        // Compter les correspondances pour chaque type
        const scores = {};
        Object.entries(testTypeConfig).forEach(([type, typeConfig]) => {
          scores[type] = typeConfig.expectedKeywords.reduce((score, keyword) => {
            const matches = (content.match(new RegExp(keyword, 'gi')) || []).length;
            return score + matches;
          }, 0);
        });

        // Trouver le type avec le meilleur score
        const detectedType = Object.entries(scores).reduce((best, [type, score]) => 
          score > best.score ? { type, score } : best, 
          { type: 'custom', score: 0 }
        ).type;

        resolve(detectedType);
      };
      reader.readAsText(file);
    });
  };

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Vérifications de base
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

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Fichier trop volumineux",
        description: "La taille maximale autorisée est de 10MB",
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);

    // Auto-remplir le nom
    if (!formData.name) {
      setFormData(prev => ({
        ...prev,
        name: file.name.replace(/\.[^/.]+$/, "")
      }));
    }

    // Détecter le type de fichier
    try {
      const detectedType = await detectFileType(file);
      
      if (detectedType !== testType && detectedType !== 'custom') {
        setTypeWarning({
          detected: detectedType,
          expected: testType,
          detectedConfig: testTypeConfig[detectedType]
        });
      } else {
        setTypeWarning(null);
      }
    } catch (error) {
      console.error('Erreur lors de la détection du type:', error);
      setTypeWarning(null);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.py', '.js', '.json', '.yml', '.yaml', '.txt']
    },
    multiple: false
  });

  const uploadFile = async () => {
    if (!selectedFile) {
      toast({
        title: "Aucun fichier sélectionné",
        description: "Veuillez sélectionner un fichier à uploader",
        variant: "destructive"
      });
      return;
    }

    if (!formData.name.trim()) {
      toast({
        title: "Nom requis",
        description: "Veuillez entrer un nom pour le test",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('file', selectedFile);
      formDataToSend.append('name', formData.name.trim());
      formDataToSend.append('file_type', testType);
      formDataToSend.append('description', formData.description);

      const result = await testApi.uploadFile(formDataToSend);
      
      toast({
        title: "Test uploadé avec succès !",
        description: `${result.name} a été ajouté à vos tests ${config.title.toLowerCase()}`,
        duration: 3000,
      });

      // Callback pour informer le parent
      if (onUploadSuccess) {
        onUploadSuccess(result);
      }

      // Fermer le modal
      onClose();

    } catch (error) {
      toast({
        title: "Erreur d'upload",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setFormData({ name: '', description: '' });
    setTypeWarning(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-md"
        >
          <Card className="bg-black/90 backdrop-blur-xl border-white/20">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className={`text-${config.color}-400 flex items-center gap-2`}>
                  <FileText className="h-5 w-5" />
                  {config.title}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClose}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-gray-400 text-sm">{config.description}</p>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Alerte de type incorrect */}
              {typeWarning && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-orange-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm">
                      <p className="text-orange-400 font-medium">Type de fichier détecté différent</p>
                      <p className="text-gray-300 mt-1">
                        Ce fichier semble être un <span className="font-medium">{typeWarning.detectedConfig?.title}</span> 
                        plutôt qu'un {config.title}. Vous pouvez quand même continuer.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Formulaire */}
              <div className="space-y-3">
                <div>
                  <Label htmlFor="quick-name" className="text-white">Nom du test</Label>
                  <Input
                    id="quick-name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder={`Ex: Test ${config.title.toLowerCase()}`}
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
                
                <div>
                  <Label htmlFor="quick-description" className="text-white">Description (optionnel)</Label>
                  <Input
                    id="quick-description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Description du test..."
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
              </div>

              {/* Zone de drop */}
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
                  ${isDragActive 
                    ? 'border-blue-400 bg-blue-500/10' 
                    : 'border-white/20 hover:border-white/40 hover:bg-white/5'
                  }`}
              >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center">
                  <Upload className={`h-8 w-8 mb-2 ${isDragActive ? 'text-blue-400' : 'text-gray-400'}`} />
                  <p className="text-white text-sm font-medium mb-1">
                    {isDragActive ? 'Déposez le fichier ici' : 'Glissez-déposez ou cliquez'}
                  </p>
                  <p className="text-gray-400 text-xs">
                    .py, .js, .json, .yml, .yaml, .txt (max 10MB)
                  </p>
                </div>
              </div>

              {/* Fichier sélectionné */}
              {selectedFile && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-3 rounded-lg border flex items-center justify-between
                    ${typeWarning 
                      ? 'bg-orange-500/10 border-orange-500/30' 
                      : 'bg-green-500/10 border-green-500/30'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    {typeWarning ? (
                      <AlertTriangle className="h-4 w-4 text-orange-400" />
                    ) : (
                      <CheckCircle className="h-4 w-4 text-green-400" />
                    )}
                    <div>
                      <p className="text-white text-sm font-medium">{selectedFile.name}</p>
                      <p className="text-gray-400 text-xs">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Boutons */}
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1 border-white/20 text-white hover:bg-white/5"
                >
                  Annuler
                </Button>
                <Button
                  onClick={uploadFile}
                  disabled={isUploading || !selectedFile || !formData.name.trim()}
                  className={`flex-1 bg-${config.color}-600 hover:bg-${config.color}-700 text-white`}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Upload...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Uploader
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default QuickUploadModal;
