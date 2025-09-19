from django.apps import AppConfig


class TestsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'tests'
    verbose_name = 'Gestion des Tests'
    
    def ready(self):
        """Méthode appelée quand l'app est prête"""
        # Ici on peut ajouter des signaux ou autres initialisations
        pass
