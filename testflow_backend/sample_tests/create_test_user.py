import os
import django

# Configuration Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'testflow.settings')
django.setup()

from django.contrib.auth import get_user_model

User = get_user_model()

# Vérifier ou créer un utilisateur de test
user, created = User.objects.get_or_create(
    email='test@example.com',
    defaults={
        'first_name': 'Test',
        'last_name': 'User',
        'is_active': True
    }
)

if created:
    user.set_password('test123')
    user.save()
    print("✅ Utilisateur de test créé: test@example.com / test123")
else:
    print("ℹ️ Utilisateur de test existe déjà: test@example.com / test123")

# Vérifier l'utilisateur demo
demo_user = User.objects.filter(email='demo@testflow.com').first()
if demo_user:
    print("✅ Utilisateur demo existe: demo@testflow.com / demo123")
else:
    print("❌ Utilisateur demo n'existe pas")

print(f"Total utilisateurs: {User.objects.count()}")
