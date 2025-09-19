import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import FileUpload from '@/components/FileUpload';
import { testApi } from '@/lib/api';
import {
  Play,
  Upload,
  History,
  Settings,
  TestTube2,
  FileText,
  Trash2,
  Download,
  Eye,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';

function TestManagement() {
  const [testFiles, setTestFiles] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [runningTests, setRunningTests] = useState(new Set()); // Pour tracker les tests en cours
  const [activeTab, setActiveTab] = useState("upload");

  useEffect(() => {
    loadTestFiles();
    loadExecutions();
  }, []);

  const loadTestFiles = async () => {
    setLoading(true);
    try {
      const data = await testApi.getFiles();
      setTestFiles(data.results || data);
    } catch (error) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadExecutions = async () => {
    try {
      const data = await testApi.getExecutionHistory();
      setExecutions(data);
    } catch (error) {
      console.error('Erreur historique:', error);
    }
  };

  const executeTest = async (testFile) => {
    // Ajouter le test à la liste des tests en cours
    setRunningTests(prev => new Set([...prev, testFile.id]));
    
    try {
      toast({
        title: "Test démarré",
        description: `Exécution de ${testFile.name}...`,
      });

      const data = await testApi.executeTest(testFile.id);
      
      toast({
        title: "Test lancé avec succès !",
        description: `${testFile.name} est en cours d'exécution (ID: ${data.execution_id})`,
      });

      // Polling pour vérifier le statut du test
      const pollExecution = async (executionId) => {
        try {
          const executionData = await testApi.getExecution(executionId);
          
          if (executionData.status === 'success' || executionData.status === 'failed' || executionData.status === 'error') {
            // Test terminé
            setRunningTests(prev => {
              const newSet = new Set(prev);
              newSet.delete(testFile.id);
              return newSet;
            });
            
            toast({
              title: executionData.status === 'success' ? "Test réussi !" : "Test échoué",
              description: `${testFile.name} - Durée: ${executionData.duration_ms}ms`,
              variant: executionData.status === 'success' ? "default" : "destructive"
            });
            
            // Recharger les exécutions
            loadExecutions();
          } else if (executionData.status === 'running') {
            // Continuer le polling
            setTimeout(() => pollExecution(executionId), 2000);
          }
        } catch (error) {
          console.error('Erreur lors du polling:', error);
          setRunningTests(prev => {
            const newSet = new Set(prev);
            newSet.delete(testFile.id);
            return newSet;
          });
        }
      };
      
      // Démarrer le polling après 2 secondes
      setTimeout(() => pollExecution(data.execution_id), 2000);

    } catch (error) {
      setRunningTests(prev => {
        const newSet = new Set(prev);
        newSet.delete(testFile.id);
        return newSet;
      });
      
      toast({
        title: "Erreur d'exécution",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const deleteTestFile = async (testFile) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer "${testFile.name}" ?`)) {
      return;
    }

    try {
      await testApi.deleteFile(testFile.id);
      
      toast({
        title: "Fichier supprimé",
        description: `${testFile.name} a été supprimé`,
      });

      loadTestFiles();
    } catch (error) {
      toast({
        title: "Erreur de suppression",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getFileTypeColor = (type) => {
    const colors = {
      selenium: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      api: 'bg-green-500/20 text-green-400 border-green-500/30',
      performance: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      unit: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
      custom: 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    };
    return colors[type] || colors.custom;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-400" />;
      case 'failed':
      case 'error':
        return <XCircle className="h-4 w-4 text-red-400" />;
      case 'running':
        return <Loader2 className="h-4 w-4 text-blue-400 animate-spin" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <>
      <Helmet>
        <title>Gestion des Tests - TestFlow</title>
        <meta name="description" content="Gérez vos fichiers de test, lancez des exécutions et consultez l'historique." />
      </Helmet>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Gestion des Tests</h1>
            <p className="text-gray-400 mt-2">Upload, exécution et suivi de vos tests automatisés</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-black/20 border-white/10">
            <TabsTrigger value="upload" className="data-[state=active]:bg-white/10">
              <Upload className="h-4 w-4 mr-2" />
              Upload
            </TabsTrigger>
            <TabsTrigger value="files" className="data-[state=active]:bg-white/10">
              <FileText className="h-4 w-4 mr-2" />
              Mes Fichiers
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-white/10">
              <History className="h-4 w-4 mr-2" />
              Historique
            </TabsTrigger>
          </TabsList>

          {/* Onglet Upload */}
          <TabsContent value="upload">
            <FileUpload onUploadSuccess={() => {
              loadTestFiles();
              setActiveTab("files");
            }} />
          </TabsContent>

          {/* Onglet Mes Fichiers */}
          <TabsContent value="files">
            <Card className="bg-black/20 backdrop-blur-xl border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Mes Fichiers de Test ({testFiles.length})
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Gérez et exécutez vos fichiers de test
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 text-blue-400 animate-spin" />
                  </div>
                ) : testFiles.length === 0 ? (
                  <div className="text-center py-8">
                    <TestTube2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-400">Aucun fichier de test uploadé</p>
                    <Button 
                      onClick={() => setActiveTab("upload")}
                      className="mt-4 bg-blue-600 hover:bg-blue-700"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Uploader un fichier
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {testFiles.map((file) => (
                      <motion.div
                        key={file.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h3 className="text-white font-medium mb-1">{file.name}</h3>
                            <span className={`inline-block px-2 py-1 rounded text-xs border ${getFileTypeColor(file.file_type)}`}>
                              {file.file_type}
                            </span>
                          </div>
                        </div>

                        {file.description && (
                          <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                            {file.description}
                          </p>
                        )}

                        <div className="flex items-center gap-2 text-xs text-gray-400 mb-4">
                          <Calendar className="h-3 w-3" />
                          {new Date(file.created_at).toLocaleDateString('fr-FR')}
                          {file.file_size && (
                            <>
                              <span>•</span>
                              <span>{formatFileSize(file.file_size)}</span>
                            </>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => executeTest(file)}
                            disabled={runningTests.has(file.id)}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-600"
                          >
                            {runningTests.has(file.id) ? (
                              <>
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                En cours...
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3 mr-1" />
                                Exécuter
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteTestFile(file)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Onglet Historique */}
          <TabsContent value="history">
            <Card className="bg-black/20 backdrop-blur-xl border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Historique des Exécutions
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Consultez les résultats de vos tests précédents
                </CardDescription>
              </CardHeader>
              <CardContent>
                {executions.length === 0 ? (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-400">Aucune exécution enregistrée</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {executions.map((execution) => (
                      <motion.div
                        key={execution.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between p-4 rounded-lg bg-white/5 border border-white/10"
                      >
                        <div className="flex items-center gap-3">
                          {getStatusIcon(execution.status)}
                          <div>
                            <p className="text-white font-medium">
                              {execution.test_file_name || execution.script_name}
                            </p>
                            <p className="text-gray-400 text-sm">
                              {new Date(execution.created_at).toLocaleString('fr-FR')}
                            </p>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-white text-sm">
                            {execution.duration_ms}ms
                          </p>
                          <p className="text-gray-400 text-xs">
                            {execution.environment}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

export default TestManagement;
