import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/use-toast';
import DeleteConfirmDialog from '@/components/ui/DeleteConfirmDialog';
import { testApi } from '@/lib/api';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Search,
  Download,
  Eye,
  Loader2,
  TestTube2,
  AlertCircle,
  Trash2
} from 'lucide-react';

function TestHistory() {
  const [tests, setTests] = useState([]);
  const [filteredTests, setFilteredTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [deletingTest, setDeletingTest] = useState(null);

  useEffect(() => {
    loadTests();
  }, []);

  useEffect(() => {
    filterAndSortTests();
  }, [tests, searchTerm, statusFilter, sortBy, sortOrder]);

  const loadTests = async () => {
    setLoading(true);
    try {
      const data = await testApi.getExecutionHistory();
      setTests(data);
    } catch (error) {
      console.error('Erreur lors du chargement de l\'historique:', error);
      toast({
        title: "Erreur de chargement",
        description: "Impossible de charger l'historique des tests",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortTests = () => {
    let filtered = [...tests];

    // Filtrage par terme de recherche
    if (searchTerm) {
      filtered = filtered.filter(test => 
        (test.test_file_name && test.test_file_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (test.script_name && test.script_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (test.environment && test.environment.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Filtrage par statut
    if (statusFilter !== 'all') {
      filtered = filtered.filter(test => test.status === statusFilter);
    }

    // Tri
    filtered.sort((a, b) => {
      let aVal, bVal;

      switch (sortBy) {
        case 'name':
          aVal = (a.test_file_name || a.script_name || '').toLowerCase();
          bVal = (b.test_file_name || b.script_name || '').toLowerCase();
          break;
        case 'status':
          aVal = a.status;
          bVal = b.status;
          break;
        case 'duration':
          aVal = a.duration_ms || 0;
          bVal = b.duration_ms || 0;
          break;
        case 'created_at':
        default:
          aVal = new Date(a.created_at);
          bVal = new Date(b.created_at);
          break;
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredTests(filtered);
  };

  const getTestType = (fileName) => {
    if (!fileName) return 'custom';
    const name = fileName.toLowerCase();
    if (name.includes('selenium')) return 'selenium';
    if (name.includes('api')) return 'api';
    if (name.includes('performance')) return 'performance';
    if (name.includes('unit')) return 'unit';
    return 'custom';
  };

  const getTypeColor = (type) => {
    const colors = {
      selenium: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      api: 'bg-green-500/20 text-green-400 border-green-500/30',
      performance: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      unit: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
      custom: 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    };
    return colors[type] || colors.custom;
  };

  const getStatusColor = (status) => {
    const colors = {
      success: 'bg-green-500/20 text-green-400 border-green-500/30',
      failed: 'bg-red-500/20 text-red-400 border-red-500/30',
      error: 'bg-red-500/20 text-red-400 border-red-500/30',
      running: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
    };
    return colors[status] || colors.pending;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4" />;
      case 'failed':
      case 'error':
        return <XCircle className="h-4 w-4" />;
      case 'running':
        return <Loader2 className="h-4 w-4 animate-spin" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getStatusText = (status) => {
    const texts = {
      success: 'Réussi',
      failed: 'Échoué',
      error: 'Erreur',
      running: 'En cours',
      pending: 'En attente'
    };
    return texts[status] || 'Inconnu';
  };

  const formatDuration = (ms) => {
    if (!ms) return '0ms';
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}min`;
  };

  const handleDeleteTest = async (testId, testName) => {
    setDeletingTest(testId);
    try {
      await testApi.deleteTestExecution(testId);
      setTests(tests.filter(test => test.id !== testId));
      toast({
        title: "Test supprimé",
        description: `Le test "${testName}" a été supprimé avec succès.`,
        variant: "success"
      });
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
        <title>Historique des Tests - TestFlow</title>
        <meta name="description" content="Consultez l'historique complet de vos tests automatisés avec des détails sur les performances et résultats." />
      </Helmet>

      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-white">Historique des Tests</h1>
            <p className="text-gray-400">
              {filteredTests.length} test{filteredTests.length !== 1 ? 's' : ''} sur {tests.length} au total
            </p>
          </div>
          
          <Button
            variant="outline"
            onClick={() => {
              toast({
                title: "Export en cours",
                description: "Fonctionnalité disponible prochainement"
              });
            }}
            className="border-white/20 text-white hover:bg-white/5"
          >
            <Download className="mr-2 h-4 w-4" />
            Exporter
          </Button>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-black/20 backdrop-blur-xl border-white/10">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Rechercher un test..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white/5 border-white/10 text-white"
                  />
                </div>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="success">Réussis</option>
                  <option value="failed">Échoués</option>
                  <option value="error">Erreurs</option>
                  <option value="running">En cours</option>
                </select>

                {/* Sort */}
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [column, order] = e.target.value.split('-');
                    setSortBy(column);
                    setSortOrder(order);
                  }}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-md text-white"
                >
                  <option value="created_at-desc">Plus récent</option>
                  <option value="created_at-asc">Plus ancien</option>
                  <option value="name-asc">Nom A-Z</option>
                  <option value="name-desc">Nom Z-A</option>
                  <option value="duration-desc">Durée décroissante</option>
                  <option value="duration-asc">Durée croissante</option>
                </select>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Tests Table */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-black/20 backdrop-blur-xl border-white/10">
            <CardContent className="p-0">
              {filteredTests.length === 0 ? (
                <div className="p-8 text-center">
                  <TestTube2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-white mb-2">Aucun test trouvé</h3>
                  <p className="text-gray-400">
                    {tests.length === 0 
                      ? "Aucun test n'a été exécuté pour le moment."
                      : "Aucun test ne correspond aux filtres sélectionnés."
                    }
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="text-left p-4 text-gray-300 font-medium">Nom du Test</th>
                        <th className="text-left p-4 text-gray-300 font-medium">Statut</th>
                        <th className="text-left p-4 text-gray-300 font-medium">Type</th>
                        <th className="text-left p-4 text-gray-300 font-medium">Durée</th>
                        <th className="text-left p-4 text-gray-300 font-medium">Date d'exécution</th>
                        <th className="text-left p-4 text-gray-300 font-medium">Environnement</th>
                        <th className="text-left p-4 text-gray-300 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTests.map((test, index) => {
                        const testType = getTestType(test.test_file_name || test.script_name);
                        return (
                          <motion.tr
                            key={test.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.02 }}
                            className="border-b border-white/5 hover:bg-white/2 transition-colors"
                          >
                            {/* Nom */}
                            <td className="p-4">
                              <div>
                                <p className="text-white font-medium">
                                  {test.test_file_name || test.script_name || 'Test sans nom'}
                                </p>
                                {test.description && (
                                  <p className="text-gray-400 text-sm mt-1 max-w-xs truncate">
                                    {test.description}
                                  </p>
                                )}
                              </div>
                            </td>

                            {/* Statut */}
                            <td className="p-4">
                              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm border ${getStatusColor(test.status)}`}>
                                {getStatusIcon(test.status)}
                                {getStatusText(test.status)}
                              </div>
                            </td>

                            {/* Type */}
                            <td className="p-4">
                              <span className={`inline-block px-2 py-1 rounded text-xs border ${getTypeColor(testType)}`}>
                                {testType.charAt(0).toUpperCase() + testType.slice(1)}
                              </span>
                            </td>

                            {/* Durée */}
                            <td className="p-4">
                              <div className="flex items-center gap-1 text-gray-300">
                                <Clock className="h-3 w-3" />
                                <span>{formatDuration(test.duration_ms)}</span>
                              </div>
                            </td>

                            {/* Date */}
                            <td className="p-4">
                              <div className="text-gray-300">
                                <div>{new Date(test.created_at).toLocaleDateString('fr-FR')}</div>
                                <div className="text-xs text-gray-400">
                                  {new Date(test.created_at).toLocaleTimeString('fr-FR')}
                                </div>
                              </div>
                            </td>

                            {/* Environnement */}
                            <td className="p-4">
                              <span className="text-gray-300 text-sm">
                                {test.environment || 'Standard'}
                              </span>
                            </td>

                            {/* Actions */}
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    toast({
                                      title: `Détails du test`,
                                      description: `${test.test_file_name || test.script_name} - ${getStatusText(test.status)} en ${formatDuration(test.duration_ms)}`
                                    });
                                  }}
                                  className="text-gray-400 hover:text-white hover:bg-white/5"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                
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
                                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                  >
                                    {deletingTest === test.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-4 w-4" />
                                    )}
                                  </Button>
                                </DeleteConfirmDialog>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </>
  );
}

export default TestHistory;