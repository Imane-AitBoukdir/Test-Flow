# TestFlow - Plateforme de Tests Automatisés

## 🚀 Présentation

TestFlow est une plateforme moderne de gestion et d'exécution de tests automatisés construite avec Django (backend) et React (frontend). Elle permet aux utilisateurs d'uploader, gérer et exécuter leurs scripts de test via une interface web intuitive.

## ✨ Fonctionnalités Principales

### Dashboard
- **Vue d'ensemble** : Statistiques en temps réel des tests
- **Lancement rapide** : Exécution directe de tests prédéfinis
- **Actions rapides** : Tests Selenium, API et Performance
- **Historique récent** : Dernières exécutions avec résultats

### Gestion des Tests
- **Upload de fichiers** : Glisser-déposer pour uploader des tests
- **Types supportés** : Python (.py), JavaScript (.js), JSON, YAML, TXT
- **Validation automatique** : Vérification de taille et format
- **Catégorisation** : Selenium, API, Performance, Unit, Custom
- **Exécution directe** : Lancement des tests depuis l'interface
- **Gestion complète** : Modification, suppression, duplication

### Historique et Statistiques
- **Historique détaillé** : Toutes les exécutions passées
- **Métriques avancées** : Temps d'exécution, taux de réussite
- **Filtrage et recherche** : Par date, statut, type
- **Graphiques visuels** : Tendances et évolutions

## 🏗️ Architecture Technique

### Backend (Django)
```
testflow_backend/
├── testflow/              # Configuration principale
├── apps/
│   └── authentication/   # Gestion utilisateurs et auth JWT
└── tests/                 # App de gestion des tests
    ├── models.py         # Modèles de données
    ├── serializers.py    # Sérialisation API REST
    ├── views.py          # Logique métier et API
    └── urls.py           # Routes API
```

### Frontend (React + Vite)
```
frontend/
├── src/
│   ├── components/       # Composants réutilisables
│   │   ├── ui/          # Composants UI (Shadcn/ui)
│   │   ├── Layout.jsx   # Layout principal avec navigation
│   │   └── FileUpload.jsx # Composant d'upload
│   ├── pages/           # Pages principales
│   │   ├── Dashboard.jsx     # Tableau de bord
│   │   ├── TestManagement.jsx # Gestion des tests
│   │   ├── TestHistory.jsx   # Historique
│   │   └── Statistics.jsx    # Statistiques
│   └── contexts/        # Contextes React (Auth)
```

## 📋 Modèles de Données

### TestFile
- Stockage des fichiers de test uploadés
- Types : selenium, api, performance, unit, custom
- Validation automatique et métadonnées

### TestExecution
- Historique des exécutions
- Statuts : pending, running, success, failed, error, cancelled
- Métriques : temps d'exécution, assertions, couverture


### TestSchedule
- Programmation automatique des tests
- Fréquences : once, daily, weekly, monthly, custom

## 🔌 API Endpoints

### Authentification
```
POST /api/auth/login/      # Connexion
POST /api/auth/register/   # Inscription
POST /api/auth/refresh/    # Renouvellement token
```

### Gestion des Fichiers
```
GET    /api/tests/files/           # Liste des fichiers
POST   /api/tests/files/           # Upload fichier
GET    /api/tests/files/{id}/      # Détails fichier
DELETE /api/tests/files/{id}/      # Suppression
POST   /api/tests/files/{id}/execute/ # Exécution
```

### Exécutions
```
GET  /api/tests/executions/history/  # Historique
POST /api/tests/executions/launch/   # Lancement rapide
GET  /api/tests/executions/stats/    # Statistiques
```

### Dashboard
```
GET  /api/tests/dashboard/overview/      # Vue d'ensemble
POST /api/tests/dashboard/run-selenium/  # Tests Selenium
POST /api/tests/dashboard/run-api/       # Tests API
POST /api/tests/dashboard/run-performance/ # Tests Performance
```

## 🛠️ Installation et Configuration

### Prérequis
- Docker Desktop
- Node.js 18+ (pour le frontend)
- Git

### Backend (Django + PostgreSQL)

1. **Cloner le projet**
```bash
git clone <votre-repo>
cd testflow_backend
```

2. **Configuration environnement**
```bash
# Créer le fichier .env
DEBUG=1
SECRET_KEY=your_secret_key_here
ALLOWED_HOSTS=*

POSTGRES_DB=testflowdb
POSTGRES_USER=testflowuser
POSTGRES_PASSWORD=testflowpass
```

3. **Lancer avec Docker**
```bash
# Démarrer Docker Desktop
docker-compose up --build -d

# Vérifier les logs
docker-compose logs -f backend
```

4. **Créer un superutilisateur (optionnel)**
```bash
docker-compose exec backend python manage.py createsuperuser
```

### Frontend (React + Vite)

1. **Installation des dépendances**
```bash
cd frontend
npm install
```

2. **Installer react-dropzone**
```bash
npm install react-dropzone
```

3. **Lancer le serveur de développement**
```bash
npm run dev
```

## 🎯 Utilisation

### 1. Connexion
- Aller sur `http://localhost:5173`
- Se connecter ou créer un compte
- Accéder au dashboard

### 2. Upload de Tests
- Aller dans "Mes Tests"
- Onglet "Upload"
- Glisser-déposer un fichier de test (.py, .js, etc.)
- Remplir les informations (nom, type, description)
- Valider l'upload

### 3. Exécution de Tests
- **Depuis "Mes Tests"** : Cliquer sur "Exécuter" sur un fichier
- **Depuis le Dashboard** : Utiliser le "Lancement Rapide"
- **Actions rapides** : Tests prédéfinis (Selenium, API, Performance)

### 4. Suivi des Résultats
- **Historique** : Voir toutes les exécutions passées
- **Dashboard** : Statistiques en temps réel
- **Notifications** : Toast de confirmation/erreur

## 📁 Exemples de Tests

### Test Selenium (Python)
```python
#!/usr/bin/env python3
import time
import sys
from datetime import datetime

def test_login_simulation():
    print("🔍 Démarrage du test de connexion...")
    # Simulation des étapes
    steps = [
        ("Ouverture du navigateur", 1),
        ("Navigation vers la page", 1.5),
        ("Saisie des identifiants", 2),
        ("Validation", 1)
    ]
    
    for step, duration in steps:
        print(f"📋 {step}...")
        time.sleep(duration)
        print(f"✅ {step} - OK")
    
    return True

if __name__ == "__main__":
    test_login_simulation()
    sys.exit(0)
```

### Test API (JavaScript)
```javascript
// Test API avec Node.js
const axios = require('axios');

async function testAPI() {
    console.log('🌐 Test des endpoints API...');
    
    const endpoints = [
        '/api/auth/login',
        '/api/tests/files',
        '/api/dashboard/overview'
    ];
    
    for (const endpoint of endpoints) {
        console.log(`📡 Test de ${endpoint}...`);
        // Simulation du test
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log(`✅ ${endpoint} - OK`);
    }
}

testAPI().catch(console.error);
```

## 🔧 Configuration Avancée

### Variables d'Environnement Backend
```env
# Debug
DEBUG=1

# Sécurité
SECRET_KEY=your-super-secret-key
ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0

# Base de données
POSTGRES_DB=testflowdb
POSTGRES_USER=testflowuser
POSTGRES_PASSWORD=testflowpass

# JWT
JWT_ACCESS_TOKEN_LIFETIME=60  # minutes
JWT_REFRESH_TOKEN_LIFETIME=1440  # minutes (24h)
```

### Personnalisation Frontend
```javascript
// Configuration API dans src/config.js
export const API_BASE_URL = 'http://localhost:8000/api';
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_EXTENSIONS = ['.py', '.js', '.json', '.yml', '.yaml', '.txt'];
```

## 🚨 Dépannage

### Problèmes Courants

**1. Docker ne démarre pas**
```bash
# Vérifier que Docker Desktop est lancé
docker version

# Nettoyer les conteneurs
docker-compose down
docker system prune -f
docker-compose up --build
```

**2. Erreur de migration Django**
```bash
# Recréer les migrations
docker-compose exec backend python manage.py makemigrations
docker-compose exec backend python manage.py migrate
```

**3. Problème CORS Frontend**
```python
# Dans settings.py
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
```

**4. Erreur d'upload de fichier**
- Vérifier la taille (max 10MB)
- Vérifier l'extension autorisée
- Vérifier les permissions du dossier media/

### Logs et Debug
```bash
# Logs Docker
docker-compose logs -f backend
docker-compose logs -f db

# Logs Django dans le conteneur
docker-compose exec backend python manage.py check
docker-compose exec backend python manage.py test

# Accès au shell Django
docker-compose exec backend python manage.py shell
```


## 📝 Fonctionnalités à Venir

- [ ] Programmation automatique de tests
- [ ] Rapports détaillés en PDF/HTML
- [ ] Intégration CI/CD (GitHub Actions, GitLab CI)
- [ ] Tests en parallèle
- [ ] Notifications par email/Slack
- [ ] Interface d'administration avancée
- [ ] Gestion des environnements de test
- [ ] Métriques avancées et alertes

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commiter les changes (`git commit -m 'Add AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 License

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.
