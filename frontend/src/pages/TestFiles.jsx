import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/use-toast';
import DeleteConfirmDialog from '@/components/ui/DeleteConfirmDialog';
import { testApi } from '@/lib/api';
import { 
  FileText, 
  Upload, 
  Play, 
  Search,
  Loader2,
  TestTube2,
  Calendar,
  Trash2,
  FileCode,
  FileCheck
} from 'lucide-react';

function TestFiles() {
  const [testFiles, setTestFiles] = useState([]);
  const [filteredFiles, setFilteredFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [executingTest, setExecutingTest] = useState(null);
  const [deletingFile, setDeletingFile] = useState(null);

  useEffect(() => {
    loadTestFiles();
  }, []);

  useEffect(() => {
    filterFiles();
  }, [testFiles, searchTerm]);

  const loadTestFiles = async () => {
    setLoading(true);
    try {
      const data = await testApi.getFiles();
      setTestFiles(data);
    } catch (error) {
      console.error('Erreur lors du chargement des fichiers:', error);
      toast({
        title: "Erreur de chargement",
        description: "Impossible de charger les fichiers de test",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filterFiles = () => {
    let filtered = [...testFiles];

    if (searchTerm) {
      filtered = filtered.filter(file => 
        file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (file.description && file.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    setFilteredFiles(filtered);
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name);
      formData.append('description', `Test uploadé le ${new Date().toLocaleDateString('fr-FR')}`);

      await testApi.uploadFile(formData);
      toast({
        title: "Fichier uploadé",
        description: `Le fichier "${file.name}" a été uploadé avec succès.`,
        variant: "success"
      });
      loadTestFiles();
    } catch (error) {
      console.error('Erreur lors de l\'upload:', error);
      toast({
        title: "Erreur d'upload",
        description: error.message || "Impossible d'uploader le fichier",
        variant: "destructive"
      });
    } finally {
      setUploadingFile(false);
      event.target.value = '';
    }
  };

  const handleExecuteTest = async (fileId, fileName) => {
    setExecutingTest(fileId);
    try {
      const result = await testApi.executeTest(fileId);
      toast({
        title: "Test démarré",
        description: `L'exécution du test "${fileName}" a été démarrée.`,
        variant: "success"
      });
    } catch (error) {
      console.error('Erreur lors de l\'exécution:', error);
      toast({
        title: "Erreur d'exécution",
        description: error.message || "Impossible d'exécuter le test",
        variant: "destructive"
      });
    } finally {
      setExecutingTest(null);
    }
  };

  const handleDeleteFile = async (fileId, fileName) => {
    setDeletingFile(fileId);
    try {
      await testApi.deleteFile(fileId);
      setTestFiles(testFiles.filter(file => file.id !== fileId));
      toast({
        title: "Fichier supprimé",
        description: `Le fichier "${fileName}" et toutes ses exécutions ont été supprimés avec succès.`,
        variant: "success"
      });
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      toast({
        title: "Erreur de suppression",
        description: error.response?.data?.message || "Impossible de supprimer le fichier",
        variant: "destructive"
      });
    } finally {
      setDeletingFile(null);
    }
  };

  const getFileIcon = (fileName) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'py':
        return <FileCode className="h-5 w-5 text-blue-400" />;
      case 'js':
      case 'ts':
        return <FileCode className="h-5 w-5 text-yellow-400" />;
      default:
        return <FileText className="h-5 w-5 text-gray-400" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 text-blue-400 animate-spin" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Fichiers de Test - TestFlow</title>
        <meta name="description" content="Gérez vos fichiers de test automatisés - uploadez, exécutez et supprimez vos tests." />
      </Helmet>

      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-white">Fichiers de Test</h1>
            <p className="text-gray-400">
              {filteredFiles.length} fichier{filteredFiles.length !== 1 ? 's' : ''} sur {testFiles.length} au total
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".py,.js,.ts"
                onChange={handleFileUpload}
                className="hidden"
                disabled={uploadingFile}
              />
              <Button
                variant="outline"
                disabled={uploadingFile}
                className="border-white/20 text-white hover:bg-white/5"
              >
                {uploadingFile ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                {uploadingFile ? 'Upload...' : 'Uploader'}
              </Button>
            </label>
          </div>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-black/20 backdrop-blur-xl border-white/10">
            <CardContent className="p-6">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher un fichier de test..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10 text-white"
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Files Grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredFiles.length === 0 ? (
            <div className="col-span-full">
              <Card className="bg-black/20 backdrop-blur-xl border-white/10">
                <CardContent className="p-8 text-center">
                  <TestTube2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-white mb-2">
                    {testFiles.length === 0 ? "Aucun fichier de test" : "Aucun fichier trouvé"}
                  </h3>
                  <p className="text-gray-400">
                    {testFiles.length === 0 
                      ? "Uploadez votre premier fichier de test pour commencer."
                      : "Aucun fichier ne correspond à votre recherche."
                    }
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : (
            filteredFiles.map((file, index) => (
              <motion.div
                key={file.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="bg-black/20 backdrop-blur-xl border-white/10 hover:border-white/20 transition-colors h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        {getFileIcon(file.name)}
                        <div>
                          <CardTitle className="text-white text-lg truncate max-w-[180px]">
                            {file.name}
                          </CardTitle>
                          <div className="flex items-center gap-1 text-gray-400 text-sm">
                            <Calendar className="h-3 w-3" />
                            {new Date(file.created_at).toLocaleDateString('fr-FR')}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pt-0 space-y-4">
                    {file.description && (
                      <p className="text-gray-400 text-sm line-clamp-2">
                        {file.description}
                      </p>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded">
                        {file.executions_count || 0} exécution{(file.executions_count || 0) !== 1 ? 's' : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        onClick={() => handleExecuteTest(file.id, file.name)}
                        disabled={executingTest === file.id}
                        size="sm"
                        className="flex-1 bg-blue-600 hover:bg-blue-700"
                      >
                        {executingTest === file.id ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-1" />
                        ) : (
                          <Play className="h-4 w-4 mr-1" />
                        )}
                        {executingTest === file.id ? 'Démarrage...' : 'Exécuter'}
                      </Button>
                      
                      <DeleteConfirmDialog
                        title="Supprimer le fichier de test"
                        description={`Êtes-vous sûr de vouloir supprimer le fichier "${file.name}" ? Cette action supprimera également toutes les exécutions et statistiques associées et ne peut pas être annulée.`}
                        onConfirm={() => handleDeleteFile(file.id, file.name)}
                        isLoading={deletingFile === file.id}
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={deletingFile === file.id}
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:border-red-500/50"
                        >
                          {deletingFile === file.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </DeleteConfirmDialog>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </motion.div>
      </div>
    </>
  );
}

export default TestFiles;
