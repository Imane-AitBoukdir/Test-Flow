from django.db import models
from django.contrib.auth import get_user_model
import uuid
import os

User = get_user_model()

class TestFile(models.Model):
    """Modèle pour stocker les fichiers de test uploadés"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='test_files')
    name = models.CharField(max_length=255)
    file = models.FileField(upload_to='test_files/')
    file_type = models.CharField(max_length=50, choices=[
        ('selenium', 'Selenium Test'),
        ('api', 'API Test'),
        ('performance', 'Performance Test'),
        ('unit', 'Unit Test'),
        ('custom', 'Custom Test'),
    ])
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        ordering = ['-created_at']
        
    def __str__(self):
        return f"{self.name} - {self.user.email}"
    
    def delete(self, *args, **kwargs):
        # Supprimer le fichier du système de fichiers
        if self.file:
            if os.path.isfile(self.file.path):
                os.remove(self.file.path)
        super().delete(*args, **kwargs)


class TestExecution(models.Model):
    """Modèle pour stocker les résultats d'exécution des tests"""
    STATUS_CHOICES = [
        ('pending', 'En attente'),
        ('running', 'En cours'),
        ('success', 'Réussi'),
        ('failed', 'Échoué'),
        ('error', 'Erreur'),
        ('cancelled', 'Annulé'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='test_executions')
    test_file = models.ForeignKey(TestFile, on_delete=models.CASCADE, related_name='executions', null=True, blank=True)
    script_name = models.CharField(max_length=255)  # Pour les tests prédéfinis
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # Métriques d'exécution
    start_time = models.DateTimeField(auto_now_add=True)
    end_time = models.DateTimeField(null=True, blank=True)
    execution_time = models.FloatField(null=True, blank=True)  # en secondes
    
    # Résultats
    output = models.TextField(blank=True, null=True)
    error_message = models.TextField(blank=True, null=True)
    
    # Métriques détaillées
    assertions_passed = models.IntegerField(default=0)
    assertions_failed = models.IntegerField(default=0)
    test_coverage = models.FloatField(null=True, blank=True)
    
    # Métadonnées
    environment = models.CharField(max_length=100, default='development')
    browser = models.CharField(max_length=50, blank=True, null=True)  # Pour les tests Selenium
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
        
    def __str__(self):
        return f"{self.script_name} - {self.status} - {self.user.email}"
    
    @property
    def duration_ms(self):
        """Retourne la durée en millisecondes"""
        if self.execution_time:
            return round(self.execution_time * 1000)
        return 0


class TestSuite(models.Model):
    """Modèle pour grouper plusieurs tests en suite"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='test_suites')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    test_files = models.ManyToManyField(TestFile, related_name='test_suites')
    
    # Configuration d'exécution
    parallel_execution = models.BooleanField(default=False)
    max_retries = models.IntegerField(default=0)
    timeout = models.IntegerField(default=300)  # en secondes
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        ordering = ['-created_at']
        
    def __str__(self):
        return f"{self.name} - {self.user.email}"


class TestSchedule(models.Model):
    """Modèle pour programmer l'exécution automatique des tests"""
    FREQUENCY_CHOICES = [
        ('once', 'Une fois'),
        ('daily', 'Quotidien'),
        ('weekly', 'Hebdomadaire'),
        ('monthly', 'Mensuel'),
        ('custom', 'Personnalisé'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='test_schedules')
    name = models.CharField(max_length=255)
    test_suite = models.ForeignKey(TestSuite, on_delete=models.CASCADE, related_name='schedules', null=True, blank=True)
    test_file = models.ForeignKey(TestFile, on_delete=models.CASCADE, related_name='schedules', null=True, blank=True)
    
    # Configuration de planification
    frequency = models.CharField(max_length=20, choices=FREQUENCY_CHOICES)
    scheduled_time = models.DateTimeField()
    cron_expression = models.CharField(max_length=100, blank=True, null=True)  # Pour custom
    
    # État
    is_active = models.BooleanField(default=True)
    last_run = models.DateTimeField(null=True, blank=True)
    next_run = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        
    def __str__(self):
        return f"{self.name} - {self.frequency} - {self.user.email}"
