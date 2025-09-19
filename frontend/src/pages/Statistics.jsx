import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { testApi } from '@/lib/api';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  TrendingUp, 
  Target, 
  Clock, 
  Activity,
  Calendar,
  BarChart3
} from 'lucide-react';

function Statistics() {
  const [tests, setTests] = useState([]);
  const [stats, setStats] = useState({
    totalTests: 0,
    successRate: 0,
    avgDuration: 0,
    testsThisWeek: 0,
    totalFiles: 0
  });
  const [chartData, setChartData] = useState({
    timeline: [],
    performance: [],
    distribution: [],
    typeDistribution: []
  });

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      // Charger les statistiques depuis l'API
      const [executionsData, filesData] = await Promise.all([
        testApi.getExecutionHistory(),
        testApi.getFiles()
      ]);

      setTests(executionsData);

      // Calculer les statistiques
      const totalTests = executionsData.length;
      const passedTests = executionsData.filter(test => test.status === 'success').length;
      const failedTests = executionsData.filter(test => test.status === 'failed' || test.status === 'error').length;
      const successRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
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
        successRate,
        avgDuration,
        testsThisWeek,
        totalFiles: Array.isArray(filesData) ? filesData.length : filesData.results?.length || 0
      });

      // Préparer les données de graphique
      prepareChartData(executionsData);
    } catch (error) {
      console.error('Erreur lors du chargement des statistiques:', error);
      // Fallback vers des données vides
      setStats({
        totalTests: 0,
        successRate: 0,
        avgDuration: 0,
        testsThisWeek: 0,
        totalFiles: 0
      });
    }
  };

  const prepareChartData = (tests) => {
    // Timeline data (last 7 days)
    const timeline = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      const dayTests = tests.filter(test => 
        test.created_at.split('T')[0] === dateStr
      );
      
      timeline.push({
        date: date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }),
        total: dayTests.length,
        passed: dayTests.filter(t => t.status === 'success').length,
        failed: dayTests.filter(t => t.status === 'failed' || t.status === 'error').length
      });
    }

    // Performance data (duration over time)
    const performance = tests.slice(-10).map((test, index) => ({
      test: test.script_name || `Test ${index + 1}`,
      duration: test.duration_ms || 0,
      assertions: test.assertions_passed || 0,
      coverage: test.test_coverage || 0
    }));

    // Distribution data par type de fichier
    const typeDistribution = {};
    tests.forEach(test => {
      // Extraire le type depuis le nom du fichier ou utiliser 'custom'
      let type = 'custom';
      if (test.test_file_name) {
        if (test.test_file_name.toLowerCase().includes('selenium')) type = 'selenium';
        else if (test.test_file_name.toLowerCase().includes('api')) type = 'api';
        else if (test.test_file_name.toLowerCase().includes('performance')) type = 'performance';
        else if (test.test_file_name.toLowerCase().includes('unit')) type = 'unit';
      }
      typeDistribution[type] = (typeDistribution[type] || 0) + 1;
    });

    const distribution = Object.entries(typeDistribution).map(([type, count]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      value: count,
      color: {
        selenium: '#3b82f6',
        api: '#10b981',
        performance: '#8b5cf6',
        unit: '#f59e0b',
        custom: '#6b7280'
      }[type] || '#6b7280'
    }));

    // Distribution des statuts
    const statusDistribution = [
      { 
        name: 'Réussis', 
        value: tests.filter(t => t.status === 'success').length, 
        color: '#10b981' 
      },
      { 
        name: 'Échoués', 
        value: tests.filter(t => t.status === 'failed' || t.status === 'error').length, 
        color: '#ef4444' 
      },
      { 
        name: 'En cours', 
        value: tests.filter(t => t.status === 'running' || t.status === 'pending').length, 
        color: '#f59e0b' 
      }
    ].filter(item => item.value > 0);

    setChartData({ 
      timeline, 
      performance, 
      distribution: statusDistribution,
      typeDistribution: distribution 
    });
  };

  const StatCard = ({ title, value, icon: Icon, color, description }) => (
    <Card className={`bg-gradient-to-br ${color} border-white/10 backdrop-blur-xl`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/80 text-sm font-medium">{title}</p>
            <p className="text-3xl font-bold text-white">{value}</p>
            {description && (
              <p className="text-white/60 text-xs mt-1">{description}</p>
            )}
          </div>
          <Icon className="h-8 w-8 text-white/80" />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <>
      <Helmet>
        <title>Statistiques - TestFlow</title>
        <meta name="description" content="Analysez les performances de vos tests avec des statistiques détaillées et des visualisations graphiques." />
      </Helmet>

      <div className="space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <StatCard
              title="Total Tests"
              value={stats.totalTests}
              icon={BarChart3}
              color="from-blue-500/20 to-blue-600/20"
              description="Tests exécutés"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <StatCard
              title="Fichiers Tests"
              value={stats.totalFiles}
              icon={Activity}
              color="from-indigo-500/20 to-indigo-600/20"
              description="Fichiers uploadés"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <StatCard
              title="Taux de Réussite"
              value={`${stats.successRate}%`}
              icon={Target}
              color="from-green-500/20 to-green-600/20"
              description="Tests réussis"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <StatCard
              title="Durée Moyenne"
              value={`${stats.avgDuration}ms`}
              icon={Clock}
              color="from-purple-500/20 to-purple-600/20"
              description="Temps d'exécution"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <StatCard
              title="Cette Semaine"
              value={stats.testsThisWeek}
              icon={Calendar}
              color="from-orange-500/20 to-orange-600/20"
              description="Tests récents"
            />
          </motion.div>
        </div>

        {/* Charts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="bg-black/20 backdrop-blur-xl border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Analyses Détaillées
              </CardTitle>
              <CardDescription className="text-gray-400">
                Visualisations des performances et tendances
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="timeline" className="space-y-4">
                <TabsList className="bg-white/5 border-white/10">
                  <TabsTrigger value="timeline">Chronologie</TabsTrigger>
                  <TabsTrigger value="performance">Performance</TabsTrigger>
                  <TabsTrigger value="distribution">Statuts</TabsTrigger>
                  <TabsTrigger value="types">Types de Tests</TabsTrigger>
                </TabsList>

                <TabsContent value="timeline" className="space-y-4">
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData.timeline}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="date" stroke="#9ca3af" />
                        <YAxis stroke="#9ca3af" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1f2937', 
                            border: '1px solid #374151',
                            borderRadius: '8px',
                            color: '#fff'
                          }} 
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="passed" 
                          stroke="#10b981" 
                          strokeWidth={2}
                          name="Tests Réussis"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="failed" 
                          stroke="#ef4444" 
                          strokeWidth={2}
                          name="Tests Échoués"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>

                <TabsContent value="performance" className="space-y-4">
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData.performance}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="test" stroke="#9ca3af" />
                        <YAxis stroke="#9ca3af" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1f2937', 
                            border: '1px solid #374151',
                            borderRadius: '8px',
                            color: '#fff'
                          }} 
                        />
                        <Legend />
                        <Bar dataKey="duration" fill="#8b5cf6" name="Durée (ms)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>

                <TabsContent value="distribution" className="space-y-4">
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData.distribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {chartData.distribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1f2937', 
                            border: '1px solid #374151',
                            borderRadius: '8px',
                            color: '#fff'
                          }} 
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>

                <TabsContent value="types" className="space-y-4">
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData.typeDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {chartData.typeDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#1f2937', 
                            border: '1px solid #374151',
                            borderRadius: '8px',
                            color: '#fff'
                          }} 
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>

        {/* Additional Insights */}
        {tests.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <Card className="bg-black/20 backdrop-blur-xl border-white/10">
              <CardHeader>
                <CardTitle className="text-white text-lg">Insights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <Target className="h-5 w-5 text-green-400" />
                  <div>
                    <p className="text-white text-sm font-medium">
                      Taux de réussite: {stats.successRate}%
                    </p>
                    <p className="text-green-400 text-xs">
                      {stats.successRate >= 80 ? 'Excellent' : stats.successRate >= 60 ? 'Bon' : 'À améliorer'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                  <Activity className="h-5 w-5 text-purple-400" />
                  <div>
                    <p className="text-white text-sm font-medium">
                      Performance moyenne
                    </p>
                    <p className="text-purple-400 text-xs">
                      {stats.avgDuration < 2000 ? 'Rapide' : stats.avgDuration < 5000 ? 'Normale' : 'Lente'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-black/20 backdrop-blur-xl border-white/10">
              <CardHeader>
                <CardTitle className="text-white text-lg">Recommandations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <p className="text-white text-sm font-medium mb-1">
                    Optimisation
                  </p>
                  <p className="text-blue-400 text-xs">
                    {stats.avgDuration > 3000 
                      ? 'Considérez optimiser les tests lents'
                      : 'Performance des tests satisfaisante'
                    }
                  </p>
                </div>
                
                <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                  <p className="text-white text-sm font-medium mb-1">
                    Couverture
                  </p>
                  <p className="text-orange-400 text-xs">
                    {stats.totalTests < 10 
                      ? 'Ajoutez plus de tests pour une meilleure couverture'
                      : 'Bonne couverture de tests'
                    }
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </>
  );
}

export default Statistics;