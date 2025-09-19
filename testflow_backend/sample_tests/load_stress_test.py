"""
Test de charge et de stress pour une application web
Simule une montée en charge avec des métriques de performance
"""
import time
import random
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

class LoadStressTest:
    """Tests de charge et de stress"""
    
    def __init__(self):
        self.results = []
        self.errors = []
        self.concurrent_users = 0
        self.max_concurrent = 0
        
    def simulate_user_request(self, user_id, endpoint, duration_range=(0.1, 2.0)):
        """Simule une requête utilisateur"""
        start_time = time.time()
        
        # Incrémenter les utilisateurs concurrent
        self.concurrent_users += 1
        self.max_concurrent = max(self.max_concurrent, self.concurrent_users)
        
        try:
            # Simulation de traitement avec variabilité
            processing_time = random.uniform(*duration_range)
            
            # Introduire des échecs sous forte charge
            failure_rate = min(0.05 + (self.concurrent_users * 0.02), 0.4)  # Max 40% échec
            
            if random.random() < failure_rate:
                # Simulation d'échec
                error_type = random.choice([
                    "Timeout",
                    "Connection refused", 
                    "Internal server error",
                    "Database connection error"
                ])
                raise Exception(error_type)
            
            time.sleep(min(processing_time, 1.5))  # Limite pour les tests
            
            response_time = time.time() - start_time
            
            result = {
                "user_id": user_id,
                "endpoint": endpoint,
                "response_time": response_time,
                "success": True,
                "timestamp": datetime.now(),
                "concurrent_users": self.concurrent_users
            }
            
            self.results.append(result)
            return result
            
        except Exception as e:
            error_result = {
                "user_id": user_id,
                "endpoint": endpoint,
                "error": str(e),
                "success": False,
                "timestamp": datetime.now(),
                "concurrent_users": self.concurrent_users
            }
            self.errors.append(error_result)
            return error_result
            
        finally:
            self.concurrent_users -= 1
    
    def load_test_scenario(self, scenario_name, num_users, endpoints):
        """Exécute un scénario de test de charge"""
        print(f"🔥 Démarrage du scénario: {scenario_name}")
        print(f"👥 Utilisateurs simultanés: {num_users}")
        print(f"🎯 Endpoints testés: {len(endpoints)}")
        print("-" * 50)
        
        start_time = time.time()
        
        with ThreadPoolExecutor(max_workers=num_users) as executor:
            futures = []
            
            # Créer les tâches pour chaque utilisateur
            for user_id in range(num_users):
                endpoint = random.choice(endpoints)
                future = executor.submit(
                    self.simulate_user_request, 
                    user_id, 
                    endpoint
                )
                futures.append(future)
                
                # Étaler les requêtes pour simuler un trafic réaliste
                time.sleep(random.uniform(0.01, 0.1))
            
            # Attendre que toutes les tâches se terminent
            for future in futures:
                future.result()
        
        execution_time = time.time() - start_time
        
        # Calculer les statistiques
        successful_requests = len([r for r in self.results if r["success"]])
        failed_requests = len(self.errors)
        total_requests = successful_requests + failed_requests
        
        if successful_requests > 0:
            response_times = [r["response_time"] for r in self.results if r["success"]]
            avg_response_time = sum(response_times) / len(response_times)
            min_response_time = min(response_times)
            max_response_time = max(response_times)
        else:
            avg_response_time = min_response_time = max_response_time = 0
        
        print("\n📊 RÉSULTATS DU SCÉNARIO")
        print(f"⏱️ Temps d'exécution total: {execution_time:.2f}s")
        print(f"✅ Requêtes réussies: {successful_requests}")
        print(f"❌ Requêtes échouées: {failed_requests}")
        print(f"📈 Taux de réussite: {(successful_requests/total_requests*100):.1f}%")
        print(f"🏃 Utilisateurs max simultanés: {self.max_concurrent}")
        print(f"⚡ Temps de réponse moyen: {avg_response_time:.3f}s")
        print(f"🚀 Temps de réponse min: {min_response_time:.3f}s")
        print(f"🐌 Temps de réponse max: {max_response_time:.3f}s")
        print(f"🔥 Débit: {total_requests/execution_time:.1f} req/s")
        
        return {
            "scenario": scenario_name,
            "success": successful_requests > failed_requests,
            "stats": {
                "total_requests": total_requests,
                "successful": successful_requests,
                "failed": failed_requests,
                "success_rate": successful_requests/total_requests*100,
                "avg_response_time": avg_response_time,
                "throughput": total_requests/execution_time,
                "execution_time": execution_time
            }
        }
    
    def run_load_tests(self):
        """Exécute une série de tests de charge"""
        print("🚀 DÉMARRAGE DES TESTS DE CHARGE")
        print("=" * 60)
        
        endpoints = [
            "/api/users",
            "/api/products", 
            "/api/orders",
            "/api/search",
            "/api/analytics",
            "/api/reports"
        ]
        
        scenarios = [
            {
                "name": "Charge normale",
                "users": 5,
                "expected_success": True
            },
            {
                "name": "Charge élevée", 
                "users": 15,
                "expected_success": True  # Pourrait échouer
            },
            {
                "name": "Test de stress",
                "users": 30,
                "expected_success": False  # Échouera probablement
            }
        ]
        
        scenario_results = []
        
        for scenario in scenarios:
            # Reset des compteurs
            self.results = []
            self.errors = []
            self.concurrent_users = 0
            self.max_concurrent = 0
            
            result = self.load_test_scenario(
                scenario["name"],
                scenario["users"], 
                endpoints
            )
            
            scenario_results.append(result)
            
            # Analyse du résultat
            success_rate = result["stats"]["success_rate"]
            if success_rate >= 80:
                print("🎉 Scénario RÉUSSI (>80% de succès)")
            elif success_rate >= 60:
                print("⚠️ Scénario PARTIELLEMENT RÉUSSI (60-80% de succès)")
            else:
                print("❌ Scénario ÉCHOUÉ (<60% de succès)")
            
            print("=" * 60)
            time.sleep(1)  # Pause entre scénarios
        
        # Résumé global
        print("📋 RÉSUMÉ GLOBAL DES TESTS DE CHARGE")
        successful_scenarios = sum(1 for r in scenario_results if r["success"])
        total_scenarios = len(scenario_results)
        
        print(f"✅ Scénarios réussis: {successful_scenarios}/{total_scenarios}")
        
        for result in scenario_results:
            status = "✅" if result["success"] else "❌"
            print(f"{status} {result['scenario']}: "
                  f"{result['stats']['success_rate']:.1f}% succès, "
                  f"{result['stats']['throughput']:.1f} req/s")
        
        return scenario_results

def main():
    """Point d'entrée principal"""
    tester = LoadStressTest()
    results = tester.run_load_tests()
    
    # Recommandations basées sur les résultats
    print("\n💡 RECOMMANDATIONS:")
    
    failed_scenarios = [r for r in results if not r["success"]]
    if failed_scenarios:
        print("- Optimiser les performances pour supporter plus de charge")
        print("- Investiguer les causes d'échec sous forte charge") 
        print("- Considérer la mise en place d'un load balancer")
    else:
        print("- Système robuste sous charge normale")
        print("- Envisager des tests avec plus d'utilisateurs")

if __name__ == "__main__":
    main()
