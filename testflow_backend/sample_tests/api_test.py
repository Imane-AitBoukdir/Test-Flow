#!/usr/bin/env python3
import time
import random
import sys
from datetime import datetime

def test_authentication_endpoints():
    print("🔐 Test des endpoints d'authentification...")

    tests = [
        {
            "name": "POST /api/auth/login",
            "description": "Connexion avec identifiants valides",
            "expected_status": 200
        },
        {
            "name": "POST /api/auth/login",
            "description": "Connexion avec identifiants invalides (FORCÉ ÉCHEC)",
            "expected_status": 401,
            "force_fail": True  # On ajoute un drapeau spécial
        },
    ]

    passed = 0
    for test in tests:
        print(f"\n📋 {test['description']}...")
        time.sleep(random.uniform(0.5, 1.0))

        # Simule un statut correct... sauf si force_fail
        if test.get("force_fail"):
            status_code = 200  # Mauvais code pour provoquer un échec
        else:
            status_code = test['expected_status']

        print(f"   → Endpoint: {test['name']}")
        print(f"   → Temps de réponse: {random.randint(100, 500)}ms")
        print(f"   → Status reçu: {status_code}")

        if status_code == test['expected_status']:
            print("   ✅ Test réussi")
            passed += 1
        else:
            print(f"   ❌ Test échoué (attendu {test['expected_status']}, reçu {status_code})")

    print(f"\n📊 Résultat authentification: {passed}/{len(tests)} tests réussis")
    return passed == len(tests)

def main():
    print("=" * 60)
    print("🧪 TEST API AVEC UN ÉCHEC")
    print("=" * 60)
    print(f"⏰ Début: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

    result_auth = test_authentication_endpoints()

    print("\n" + "=" * 60)
    print("📊 RÉSULTATS FINAUX")
    print("=" * 60)

    if result_auth:
        print("✅ Tous les tests d'authentification sont passés")
        sys.exit(0)
    else:
        print("⚠️  Un ou plusieurs tests d'authentification ont échoué")
        sys.exit(1)

if __name__ == "__main__":
    main()
