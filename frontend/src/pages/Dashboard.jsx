import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import DeleteConfirmDialog from '@/components/ui/DeleteConfirmDialog';
import { testApi } from '@/lib/api';
import QuickUploadModal from '@/components/QuickUploadModal';
import {
  Play,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  TestTube2,
  Zap,
  Activity,
  Upload,
  BarChart3,
  FileText,
  Loader2,
  Globe,
  Server,
  Target,
  Trash2
} from 'lucide-react';

function Dashboard() {
  const [stats, setStats] = useState({
    totalTests: 0,
    passedTests: 0,
    failedTests: 0,
    avgDuration: 0,
    totalFiles: 0,
    testsThisWeek: 0
  });
  const [recentTests, setRecentTests] = useState([]);
  const [recentFiles, setRecentFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [executingTest, setExecutingTest] = useState(null);
  const [deletingTest, setDeletingTest] = useState(null);
  const [quickUploadModal, setQuickUploadModal] = useState({ isOpen: false, testType: null });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Charger les données en parallèle
      const [executionsData, filesData] = await Promise.all([
        testApi.getExecutionHistory(),
        testApi.getFiles()
      ]);

      // Calculer les statistiques
      const totalTests = executionsData.length;
      const passedTests = executionsData.filter(test => test.status === 'success').length;
      const failedTests = executionsData.filter(test => test.status === 'failed' || test.status === 'error').length;
      const avgDuration = totalTests > 0 
        ? Math.round(executionsData.reduce((sum, test) => sum + (test.duration_ms || 0), 0) / totalTests)
        : 0;

      // Tests cette semaine
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const testsThisWeek = executionsData.filter(test => 
        new Date(test.created_at) > oneWeekAgo
      ).length;

      setStats({
        totalTests,
        passedTests,
        failedTests,
        avgDuration,
        totalFiles: Array.isArray(filesData) ? filesData.length : filesData.results?.length || 0,
        testsThisWeek
      });

      // Derniers tests (5 plus récents)
      setRecentTests(executionsData.slice(-5).reverse());

      // Derniers fichiers (3 plus récents)
      const files = Array.isArray(filesData) ? filesData : filesData.results || [];
      setRecentFiles(files.slice(-3).reverse());

    } catch (error) {
      console.error('Erreur lors du chargement des données du dashboard:', error);
      toast({
        title: "Erreur de chargement",
        description: "Impossible de charger les données du dashboard",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTest = async (testId, testName) => {
    setDeletingTest(testId);
    try {
      await testApi.deleteTestExecution(testId);
      setRecentTests(recentTests.filter(test => test.id !== testId));
      toast({
        title: "Test supprimé",
        description: `Le test "${testName}" a été supprimé avec succès.`,
        variant: "success"
      });
      // Refresh stats
      loadDashboardData();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      toast({
        title: "Erreur de suppression",
        description: error.response?.data?.message || "Impossible de supprimer le test",
        variant: "destructive"
      });
    } finally {
      setDeletingTest(null);
    }
  };

  const openQuickUpload = (testType) => {
    setQuickUploadModal({ isOpen: true, testType });
  };

  const closeQuickUpload = () => {
    setQuickUploadModal({ isOpen: false, testType: null });
  };

  const handleUploadSuccess = (result) => {
    // Recharger les données après un upload réussi
    loadDashboardData();
    toast({
      title: "Upload réussi !",
      description: `${result.name} a été ajouté à vos tests`,
    });
  };

  const quickActions = [
    {
      title: "Test Selenium",
      description: "Upload rapide d'un test de navigation web",
      icon: Globe,
      color: "blue",
      testType: "selenium",
      action: () => openQuickUpload("selenium")
    },
    {
      title: "Test API",
      description: "Upload rapide d'un test d'API REST",
      icon: Server,
      color: "green", 
      testType: "api",
      action: () => openQuickUpload("api")
    },
    {
      title: "Test Performance",
      description: "Upload rapide d'un test de performance",
      icon: Activity,
      color: "purple",
      testType: "performance",
      action: () => openQuickUpload("performance")
    },
    {
      title: "Test Unitaire",
      description: "Upload rapide d'un test unitaire",
      icon: Target,
      color: "orange",
      testType: "unit",
      action: () => openQuickUpload("unit")
    }
  ];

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
        <title>Tableau de bord - TestFlow</title>
        <meta name="description" content="Gérez et surveillez vos tests automatisés depuis votre tableau de bord TestFlow." />
      </Helmet>

      <div className="space-y-6">
        {/* Welcome Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-4xl font-bold text-white mb-2">Tableau de Bord</h1>
          <p className="text-gray-400">Vue d'ensemble de vos tests automatisés</p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            label="Total Tests" 
            value={stats.totalTests} 
            icon={<TestTube2 className="h-8 w-8 text-blue-400" />} 
            color="blue" 
          />
          <StatCard 
            label="Tests Réussis" 
            value={stats.passedTests} 
            icon={<CheckCircle className="h-8 w-8 text-green-400" />} 
            color="green" 
          />
          <StatCard 
            label="Tests Échoués" 
            value={stats.failedTests} 
            icon={<XCircle className="h-8 w-8 text-red-400" />} 
            color="red" 
          />
          <StatCard 
            label="Durée Moyenne" 
            value={`${stats.avgDuration}ms`} 
            icon={<Clock className="h-8 w-8 text-purple-400" />} 
            color="purple" 
          />
        </div>

        {/* Quick Upload Actions */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-black/20 backdrop-blur-xl border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload Rapide
              </CardTitle>
              <CardDescription className="text-gray-400">
                Accès rapide pour uploader vos tests par type
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {quickActions.map((action, index) => {
                  const Icon = action.icon;
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 * index }}
                    >
                      <Button
                        variant="ghost"
                        className="w-full h-auto p-4 flex flex-col items-center gap-3 hover:bg-white/5 border border-white/10 hover:border-white/20"
                        onClick={action.action}
                      >
                        <div className={`p-3 rounded-full bg-${action.color}-500/20`}>
                          <Icon className={`h-6 w-6 text-${action.color}-400`} />
                        </div>
                        <div className="text-center">
                          <div className="font-medium text-white text-sm">{action.title}</div>
                          <div className="text-xs text-gray-400 mt-1">{action.description}</div>
                        </div>
                      </Button>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Tests */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: 0.5 }}
          >
            <Card className="bg-black/20 backdrop-blur-xl border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Tests Récents
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Dernières exécutions de tests
                </CardDescription>
              </CardHeader>
              <CardContent>
                {recentTests.length === 0 ? (
                  <div className="text-center py-8">
                    <TestTube2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-400">Aucun test exécuté récemment</p>
                    <Button 
                      onClick={() => window.location.href = '/tests'}
                      className="mt-4 bg-blue-600 hover:bg-blue-700"
                      size="sm"
                    >
                      Commencer un test
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentTests.map((test) => (
                      <motion.div
                        key={test.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10"
                      >
                        <div className="flex items-center gap-3">
                          {test.status === 'success' ? (
                            <CheckCircle className="h-4 w-4 text-green-400" />
                          ) : test.status === 'running' ? (
                            <Loader2 className="h-4 w-4 text-blue-400 animate-spin" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-400" />
                          )}
                          <div>
                            <p className="text-white text-sm font-medium">
                              {test.test_file_name || test.script_name || 'Test'}
                            </p>
                            <p className="text-gray-400 text-xs">
                              {new Date(test.created_at).toLocaleString('fr-FR')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="text-white text-sm">{test.duration_ms || 0}ms</p>
                            <p className="text-gray-400 text-xs capitalize">{test.status}</p>
                          </div>
                          <DeleteConfirmDialog
                            title="Supprimer le test"
                            description={`Êtes-vous sûr de vouloir supprimer le test "${test.test_file_name || test.script_name}" ? Cette action supprimera également toutes les statistiques associées et ne peut pas être annulée.`}
                            onConfirm={() => handleDeleteTest(test.id, test.test_file_name || test.script_name)}
                            isLoading={deletingTest === test.id}
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={deletingTest === test.id}
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-8 w-8 p-0"
                            >
                              {deletingTest === test.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </Button>
                          </DeleteConfirmDialog>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Files & Navigation */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: 0.6 }}
          >
            <Card className="bg-black/20 backdrop-blur-xl border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Fichiers Récents
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Derniers fichiers uploadés ({stats.totalFiles} au total)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentFiles.length === 0 ? (
                  <div className="text-center py-4">
                    <FileText className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-400 text-sm">Aucun fichier uploadé</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recentFiles.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between p-2 rounded bg-white/5"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="text-white text-sm">{file.name}</p>
                            <p className="text-gray-400 text-xs capitalize">{file.file_type}</p>
                          </div>
                        </div>
                        <p className="text-gray-400 text-xs">
                          {new Date(file.created_at).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="pt-4 space-y-2">
                  <Button
                    onClick={() => window.location.href = '/tests'}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    <TestTube2 className="mr-2 h-4 w-4" />
                    Gérer mes Tests
                  </Button>
                  <Button
                    onClick={() => window.location.href = '/statistics'}
                    variant="outline"
                    className="w-full border-white/20 text-white hover:bg-white/5"
                  >
                    <BarChart3 className="mr-2 h-4 w-4" />
                    Voir les Statistiques
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Weekly Summary */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.7 }}
        >
          <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/20 backdrop-blur-xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-white text-lg font-semibold">Résumé de la Semaine</h3>
                  <p className="text-gray-400">
                    {stats.testsThisWeek} tests exécutés cette semaine
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">{stats.testsThisWeek}</p>
                  <p className="text-blue-400 text-sm">Tests</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Upload Modal */}
      <QuickUploadModal
        isOpen={quickUploadModal.isOpen}
        testType={quickUploadModal.testType}
        onClose={closeQuickUpload}
        onUploadSuccess={handleUploadSuccess}
      />
    </>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={`bg-gradient-to-br from-${color}-500/20 to-${color}-600/20 border-${color}-500/20 backdrop-blur-xl`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-${color}-200 text-sm font-medium`}>{label}</p>
              <p className="text-3xl font-bold text-white">{value}</p>
            </div>
            {icon}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default Dashboard;