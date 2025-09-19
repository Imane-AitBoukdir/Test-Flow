"""
Tests d'intégration pour une API REST
Teste les endpoints avec des réponses mixtes (succès/échec)
"""
import json
import time
import random
import requests
from datetime import datetime

class APIIntegrationTest:
    """Tests d'intégration pour API REST"""
    
    def __init__(self):
        self.base_url = "https://jsonplaceholder.typicode.com"
        self.session = requests.Session()
        self.test_results = []
    
    def simulate_api_call(self, endpoint, method="GET", data=None, expected_status=200):
        """Simule un appel API avec des résultats variables"""
        start_time = time.time()
        
        # Simulation de différents scénarios
        scenario = random.choice([
            "success",      # 40%
            "success",      # 40% (total 80% succès)
            "timeout",      # 10%
            "server_error", # 10%
        ])
        
        # Ajouter de la latence réaliste
        latency = random.uniform(0.1, 1.5)
        time.sleep(min(latency, 1.0))  # Limite pour les tests
        
        response_time = time.time() - start_time
        
        if scenario == "success":
            return {
                "success": True,
                "status_code": expected_status,
                "response_time": response_time,
                "data": {"message": f"Success from {endpoint}"}
            }
        elif scenario == "timeout":
            return {
                "success": False,
                "status_code": None,
                "response_time": response_time,
                "error": "Request timeout"
            }
        else:  # server_error
            return {
                "success": False,
                "status_code": 500,
                "response_time": response_time,
                "error": "Internal server error"
            }
    
    def test_get_users(self):
        """Test GET /users - PASSE généralement"""
        print("👥 Test: GET /users")
        result = self.simulate_api_call("/users")
        
        if result["success"] and result["status_code"] == 200:
            print(f"✅ Utilisateurs récupérés en {result['response_time']:.3f}s")
            return True
        else:
            print(f"❌ Échec: {result.get('error', 'Status code incorrect')}")
            return False
    
    def test_get_user_by_id(self):
        """Test GET /users/1 - PASSE généralement"""
        print("👤 Test: GET /users/1")
        result = self.simulate_api_call("/users/1")
        
        if result["success"]:
            print(f"✅ Utilisateur récupéré en {result['response_time']:.3f}s")
            return True
        else:
            print(f"❌ Échec: {result.get('error', 'Erreur inconnue')}")
            return False
    
    def test_create_user(self):
        """Test POST /users - ÉCHOUE parfois"""
        print("➕ Test: POST /users")
        user_data = {
            "name": "John Doe",
            "email": "john@example.com",
            "username": "johndoe"
        }
        
        result = self.simulate_api_call("/users", "POST", user_data, 201)
        
        if result["success"] and result["status_code"] == 201:
            print(f"✅ Utilisateur créé en {result['response_time']:.3f}s")
            return True
        else:
            print(f"❌ Échec création: {result.get('error', 'Status incorrect')}")
            return False
    
    def test_update_user(self):
        """Test PUT /users/1 - ÉCHOUE parfois"""
        print("✏️ Test: PUT /users/1")
        update_data = {
            "name": "Jane Doe Updated",
            "email": "jane.updated@example.com"
        }
        
        result = self.simulate_api_call("/users/1", "PUT", update_data)
        
        if result["success"]:
            print(f"✅ Utilisateur modifié en {result['response_time']:.3f}s")
            return True
        else:
            print(f"❌ Échec modification: {result.get('error', 'Erreur inconnue')}")
            return False
    
    def test_delete_user(self):
        """Test DELETE /users/1 - ÉCHOUE souvent"""
        print("🗑️ Test: DELETE /users/1")
        
        # Delete échoue plus souvent (restrictions business)
        fail_scenarios = ["success", "forbidden", "not_found", "server_error"]
        scenario = random.choice(fail_scenarios)
        
        time.sleep(random.uniform(0.1, 0.5))
        
        if scenario == "success":
            print("✅ Utilisateur supprimé")
            return True
        elif scenario == "forbidden":
            print("❌ Échec: Suppression interdite (403)")
            return False
        elif scenario == "not_found":
            print("❌ Échec: Utilisateur non trouvé (404)")
            return False
        else:
            print("❌ Échec: Erreur serveur (500)")
            return False
    
    def test_get_posts(self):
        """Test GET /posts - PASSE généralement"""
        print("📝 Test: GET /posts")
        result = self.simulate_api_call("/posts")
        
        if result["success"]:
            print(f"✅ Posts récupérés en {result['response_time']:.3f}s")
            return True
        else:
            print(f"❌ Échec: {result.get('error', 'Erreur inconnue')}")
            return False
    
    def test_search_posts(self):
        """Test recherche dans les posts - ÉCHOUE parfois"""
        print("🔍 Test: Recherche posts")
        
        # Simulation d'une recherche qui peut être lente ou échouer
        search_scenarios = ["quick_success", "slow_success", "timeout", "no_results"]
        scenario = random.choice(search_scenarios)
        
        if scenario == "quick_success":
            time.sleep(0.2)
            print("✅ Recherche rapide réussie")
            return True
        elif scenario == "slow_success":
            time.sleep(0.8)
            print("✅ Recherche lente mais réussie")
            return True
        elif scenario == "timeout":
            time.sleep(0.5)
            print("❌ Échec: Timeout de recherche")
            return False
        else:
            time.sleep(0.3)
            print("❌ Échec: Aucun résultat trouvé")
            return False
    
    def test_authentication_endpoint(self):
        """Test endpoint d'authentification - ÉCHOUE parfois"""
        print("🔐 Test: Authentification")
        
        auth_scenarios = ["valid_creds", "invalid_creds", "rate_limited", "service_down"]
        scenario = random.choice(auth_scenarios)
        
        time.sleep(random.uniform(0.2, 0.7))
        
        if scenario == "valid_creds":
            print("✅ Authentification réussie")
            return True
        elif scenario == "invalid_creds":
            print("❌ Échec: Identifiants invalides")
            return False
        elif scenario == "rate_limited":
            print("❌ Échec: Trop de tentatives (429)")
            return False
        else:
            print("❌ Échec: Service d'auth indisponible")
            return False
    
    def run_integration_tests(self):
        """Exécute tous les tests d'intégration"""
        print("🚀 Démarrage des tests d'intégration API")
        print("=" * 60)
        
        tests = [
            ("GET Users", self.test_get_users),
            ("GET User by ID", self.test_get_user_by_id),
            ("CREATE User", self.test_create_user),
            ("UPDATE User", self.test_update_user),
            ("DELETE User", self.test_delete_user),
            ("GET Posts", self.test_get_posts),
            ("Search Posts", self.test_search_posts),
            ("Authentication", self.test_authentication_endpoint),
        ]
        
        passed = 0
        failed = 0
        total_time = 0
        
        start_time = time.time()
        
        for test_name, test_func in tests:
            test_start = time.time()
            try:
                success = test_func()
                test_time = time.time() - test_start
                total_time += test_time
                
                if success:
                    passed += 1
                else:
                    failed += 1
                    
            except Exception as e:
                print(f"❌ Erreur dans {test_name}: {str(e)}")
                failed += 1
            
            print("-" * 40)
        
        total_execution_time = time.time() - start_time
        
        print("📊 RÉSUMÉ DES TESTS D'INTÉGRATION")
        print(f"✅ Tests passés: {passed}")
        print(f"❌ Tests échoués: {failed}")
        print(f"⏱️ Temps total: {total_execution_time:.2f}s")
        print(f"📈 Taux de réussite: {(passed/(passed+failed)*100):.1f}%")
        
        return {"passed": passed, "failed": failed, "total_time": total_execution_time}

def main():
    """Point d'entrée principal"""
    tester = APIIntegrationTest()
    results = tester.run_integration_tests()
    
    if results["failed"] == 0:
        print("\n🎉 Tous les tests d'intégration ont réussi!")
    else:
        print(f"\n⚠️ {results['failed']} test(s) ont échoué - investigation nécessaire")

if __name__ == "__main__":
    main()
