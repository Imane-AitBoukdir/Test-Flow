"""
Script de démonstration pour exécuter les tests d'exemple
Génère des résultats variés pour alimenter l'historique des tests
"""
import os
import sys
import django
import time
from datetime import datetime, timedelta
import random

# Configuration Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'testflow.settings')
sys.path.append('/app')
django.setup()

from tests.models import TestFile, TestExecution
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile

User = get_user_model()

def create_sample_test_files():
    """Crée les fichiers de test d'exemple dans la base de données"""
    
    # Obtenir ou créer un utilisateur de démonstration
    demo_user, created = User.objects.get_or_create(
        email='demo@testflow.com',
        defaults={
            'first_name': 'Demo',
            'last_name': 'User',
            'is_active': True
        }
    )
    
    if created:
        demo_user.set_password('demo123')
        demo_user.save()
        print("✅ Utilisateur de démonstration créé")
    
    sample_tests = [
        {
            "name": "unit_test_calculator.py",
            "description": "Tests unitaires pour calculatrice avec bugs intentionnels",
            "file_type": "unit",
            "file_content": open('/app/sample_tests/unit_test_calculator.py', 'r').read()
        },
        {
            "name": "performance_test_api.py", 
            "description": "Tests de performance API avec temps de réponse variables",
            "file_type": "performance",
            "file_content": open('/app/sample_tests/performance_test_api.py', 'r').read()
        },
        {
            "name": "selenium_ecommerce_test.py",
            "description": "Test Selenium e-commerce - parcours utilisateur complet",
            "file_type": "selenium", 
            "file_content": open('/app/sample_tests/selenium_ecommerce_test.py', 'r').read()
        },
        {
            "name": "integration_test_api.py",
            "description": "Tests d'intégration API REST avec endpoints multiples",
            "file_type": "api",
            "file_content": open('/app/sample_tests/integration_test_api.py', 'r').read()
        },
        {
            "name": "load_stress_test.py",
            "description": "Tests de charge et stress - montée en puissance",
            "file_type": "performance",
            "file_content": open('/app/sample_tests/load_stress_test.py', 'r').read()
        },
        {
            "name": "security_test.py",
            "description": "Tests de sécurité - vulnérabilités communes",
            "file_type": "custom",
            "file_content": open('/app/sample_tests/security_test.py', 'r').read()
        }
    ]
    
    created_files = []
    
    for test_data in sample_tests:
        try:
            # Vérifier si le fichier existe déjà
            existing_file = TestFile.objects.filter(
                user=demo_user,
                name=test_data["name"]
            ).first()
            
            if existing_file:
                print(f"ℹ️ Existe déjà: {test_data['name']}")
                created_files.append(existing_file)
                continue
            
            # Créer le contenu du fichier
            file_content = ContentFile(test_data["file_content"])
            file_content.name = test_data["name"]
            
            test_file = TestFile.objects.create(
                user=demo_user,
                name=test_data["name"],
                file=file_content,
                file_type=test_data["file_type"],
                description=test_data["description"]
            )
            
            print(f"✅ Créé: {test_data['name']}")
            created_files.append(test_file)
            
        except Exception as e:
            print(f"❌ Erreur création {test_data['name']}: {str(e)}")
            # Créer un fichier minimal en cas d'erreur
            test_file, created = TestFile.objects.get_or_create(
                user=demo_user,
                name=test_data["name"],
                defaults={
                    "file_type": test_data["file_type"],
                    "description": test_data["description"]
                }
            )
            created_files.append(test_file)
    
    return created_files, demo_user

def generate_test_executions(test_files, demo_user, num_executions=20):
    """Génère des exécutions de test avec des résultats variés"""
    
    statuses = ['success', 'failed', 'error']
    environments = ['development', 'staging', 'production', 'testing']
    
    executions = []
    
    for i in range(num_executions):
        # Sélection aléatoire d'un fichier de test
        test_file = random.choice(test_files)
        
        # Génération de résultats basés sur le type de test
        if 'unit_test' in test_file.name:
            # Tests unitaires: plutôt fiables
            status = random.choices(statuses, weights=[70, 25, 5])[0]
            execution_time = random.uniform(0.1, 2.0)  # en secondes
        elif 'performance' in test_file.name:
            # Tests de performance: plus d'échecs
            status = random.choices(statuses, weights=[50, 35, 15])[0]
            execution_time = random.uniform(5.0, 30.0)
        elif 'selenium' in test_file.name:
            # Tests Selenium: plus longs, plus d'échecs
            status = random.choices(statuses, weights=[45, 40, 15])[0]
            execution_time = random.uniform(15.0, 60.0)
        elif 'security' in test_file.name:
            # Tests de sécurité: résultats variables
            status = random.choices(statuses, weights=[60, 30, 10])[0]
            execution_time = random.uniform(3.0, 15.0)
        else:
            # Tests d'intégration: résultats mixtes
            status = random.choices(statuses, weights=[55, 35, 10])[0]
            execution_time = random.uniform(2.0, 10.0)
        
        # Génération d'une date dans les 30 derniers jours
        days_ago = random.randint(0, 30)
        hours_ago = random.randint(0, 23)
        minutes_ago = random.randint(0, 59)
        
        created_at = datetime.now() - timedelta(
            days=days_ago, 
            hours=hours_ago, 
            minutes=minutes_ago
        )
        
        # Définir les temps de début et fin
        start_time = created_at
        end_time = start_time + timedelta(seconds=execution_time)
        
        # Résultats de test basés sur le statut
        if status == 'success':
            assertions_passed = random.randint(8, 15)
            assertions_failed = random.randint(0, 2)
            output = f"Tests exécutés avec succès: {assertions_passed} passés, {assertions_failed} échoués"
            error_message = None
        elif status == 'failed':
            assertions_passed = random.randint(3, 10)
            assertions_failed = random.randint(3, 8)
            output = f"Tests échoués: {assertions_passed} passés, {assertions_failed} échoués"
            error_message = "Assertions failed in test cases"
        else:  # error
            assertions_passed = 0
            assertions_failed = 0
            output = "Erreur d'exécution"
            error_message = random.choice([
                "Module importation error",
                "Database connection failed", 
                "Timeout exceeded",
                "Memory allocation error",
                "Network connectivity issue"
            ])
        
        execution = TestExecution.objects.create(
            user=demo_user,
            test_file=test_file,
            script_name=test_file.name,
            status=status,
            start_time=start_time,
            end_time=end_time,
            execution_time=execution_time,
            output=output,
            error_message=error_message,
            assertions_passed=assertions_passed,
            assertions_failed=assertions_failed,
            environment=random.choice(environments),
            created_at=created_at
        )
        
        executions.append(execution)
        
        print(f"📊 Exécution créée: {test_file.name} - {status} - {execution.duration_ms}ms")
    
    return executions

def display_summary(executions):
    """Affiche un résumé des exécutions générées"""
    total = len(executions)
    success_count = len([e for e in executions if e.status == 'success'])
    failed_count = len([e for e in executions if e.status == 'failed'])
    error_count = len([e for e in executions if e.status == 'error'])
    
    print("\n" + "="*60)
    print("📈 RÉSUMÉ DES DONNÉES GÉNÉRÉES")
    print("="*60)
    print(f"📊 Total d'exécutions: {total}")
    print(f"✅ Succès: {success_count} ({success_count/total*100:.1f}%)")
    print(f"❌ Échecs: {failed_count} ({failed_count/total*100:.1f}%)")
    print(f"💥 Erreurs: {error_count} ({error_count/total*100:.1f}%)")
    
    # Statistiques par type de test
    print(f"\n📋 RÉPARTITION PAR TYPE:")
    test_types = {}
    for execution in executions:
        file_name = execution.test_file.name if execution.test_file else execution.script_name
        test_type = "unitaire" if "unit_" in file_name else \
                   "performance" if "performance" in file_name else \
                   "selenium" if "selenium" in file_name else \
                   "sécurité" if "security" in file_name else \
                   "intégration"
        
        if test_type not in test_types:
            test_types[test_type] = {"total": 0, "success": 0}
        
        test_types[test_type]["total"] += 1
        if execution.status == 'success':
            test_types[test_type]["success"] += 1
    
    for test_type, stats in test_types.items():
        success_rate = stats["success"] / stats["total"] * 100
        print(f"  {test_type.capitalize()}: {stats['total']} tests, {success_rate:.1f}% réussite")
    
    # Durées moyennes
    durations = [e.duration_ms for e in executions]
    avg_duration = sum(durations) / len(durations)
    print(f"\n⏱️ Durée moyenne: {avg_duration:.0f}ms")
    print(f"🚀 Plus rapide: {min(durations)}ms")
    print(f"🐌 Plus lent: {max(durations)}ms")

def main():
    """Fonction principale"""
    print("🚀 GÉNÉRATION DE DONNÉES DE DÉMONSTRATION")
    print("="*60)
    
    # Étape 1: Créer les fichiers de test
    print("📁 Création des fichiers de test d'exemple...")
    test_files, demo_user = create_sample_test_files()
    print(f"✅ {len(test_files)} fichiers de test disponibles\n")
    
    # Étape 2: Générer des exécutions
    print("🔄 Génération d'exécutions de test...")
    executions = generate_test_executions(test_files, demo_user, num_executions=50)
    print(f"✅ {len(executions)} exécutions générées\n")
    
    # Étape 3: Afficher le résumé
    display_summary(executions)
    
    print(f"\n🎉 Données de démonstration générées avec succès!")
    print(f"👀 Vous pouvez maintenant consulter l'historique dans l'interface web")

if __name__ == "__main__":
    main()
