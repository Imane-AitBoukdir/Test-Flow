"""
Test de performance pour une API REST
Simule des appels API avec des temps de réponse variables
"""
import time
import random
import requests
import json
from datetime import datetime

class PerformanceTestAPI:
    """Test de performance pour API"""
    
    def __init__(self):
        self.base_url = "https://jsonplaceholder.typicode.com"
        self.results = []
        
    def simulate_slow_api(self, delay_seconds):
        """Simule une API lente"""
        time.sleep(delay_seconds)
        return {"status": "success", "delay": delay_seconds}
    
    def test_api_response_time(self, endpoint, max_time=2.0):
        """Test le temps de réponse d'un endpoint"""
        start_time = time.time()
        
        try:
            # Simulation d'appel API
            if "slow" in endpoint:
                # API intentionnellement lente
                response = self.simulate_slow_api(random.uniform(1.5, 3.5))
                status_code = 200
            else:
                # API normale
                time.sleep(random.uniform(0.1, 0.5))
                response = {"data": f"Response from {endpoint}"}
                status_code = 200
                
        except Exception as e:
            return {
                "endpoint": endpoint,
                "success": False,
                "error": str(e),
                "response_time": time.time() - start_time
            }
        
        response_time = time.time() - start_time
        success = response_time <= max_time and status_code == 200
        
        return {
            "endpoint": endpoint,
            "success": success,
            "response_time": response_time,
            "status_code": status_code,
            "max_allowed_time": max_time
        }
    
    def run_performance_tests(self):
        """Exécute une suite de tests de performance"""
        test_cases = [
            {"endpoint": "/api/users", "max_time": 1.0},
            {"endpoint": "/api/posts", "max_time": 1.5},
            {"endpoint": "/api/comments", "max_time": 1.0},
            {"endpoint": "/api/slow-search", "max_time": 2.0},  # Échouera probablement
            {"endpoint": "/api/analytics", "max_time": 0.8},
            {"endpoint": "/api/slow-reports", "max_time": 1.5},  # Échouera probablement
            {"endpoint": "/api/health", "max_time": 0.5},
        ]
        
        print("🚀 Démarrage des tests de performance...")
        print("=" * 60)
        
        passed = 0
        failed = 0
        
        for test_case in test_cases:
            result = self.test_api_response_time(
                test_case["endpoint"], 
                test_case["max_time"]
            )
            
            self.results.append(result)
            
            status = "✅ PASSÉ" if result["success"] else "❌ ÉCHOUÉ"
            print(f"{status} | {result['endpoint']} | "
                  f"{result['response_time']:.3f}s (max: {result['max_allowed_time']}s)")
            
            if result["success"]:
                passed += 1
            else:
                failed += 1
                
        print("=" * 60)
        print(f"📊 Résumé: {passed} tests passés, {failed} tests échoués")
        
        return self.results

def main():
    """Point d'entrée principal"""
    tester = PerformanceTestAPI()
    results = tester.run_performance_tests()
    
    # Calcul des statistiques
    response_times = [r["response_time"] for r in results]
    avg_time = sum(response_times) / len(response_times)
    
    print(f"\n📈 Temps de réponse moyen: {avg_time:.3f}s")
    print(f"⚡ Temps minimum: {min(response_times):.3f}s")
    print(f"🐌 Temps maximum: {max(response_times):.3f}s")

if __name__ == "__main__":
    main()
