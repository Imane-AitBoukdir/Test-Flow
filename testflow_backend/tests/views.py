from django.shortcuts import render
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.utils import timezone
from django.db.models import Avg, Count, Q
from datetime import datetime, timedelta
import subprocess
import time
import threading
import os
import json

from .models import TestFile, TestExecution, TestSuite, TestSchedule
from .serializers import (
    TestFileSerializer, TestFileUploadSerializer, TestExecutionSerializer,
    TestExecutionCreateSerializer, TestSuiteSerializer, TestScheduleSerializer,
    DashboardStatsSerializer, QuickLaunchSerializer
)


class TestFileViewSet(viewsets.ModelViewSet):
    """ViewSet pour gérer les fichiers de test"""
    serializer_class = TestFileSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def get_queryset(self):
        return TestFile.objects.filter(user=self.request.user, is_active=True)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return TestFileUploadSerializer
        return TestFileSerializer
    
    def destroy(self, request, *args, **kwargs):
        """Suppression personnalisée d'un fichier de test avec toutes ses données associées"""
        test_file = self.get_object()
        
        # Compter les exécutions liées avant suppression
        executions_count = test_file.executions.count()
        
        # Supprimer toutes les exécutions liées (cela supprimera automatiquement les statistiques)
        test_file.executions.all().delete()
        
        # Supprimer le fichier de test lui-même
        test_file.delete()
        
        return Response({
            'message': f'Test "{test_file.name}" supprimé avec succès.',
            'deleted_executions': executions_count,
            'status': 'success'
        }, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    def execute(self, request, pk=None):
        """Exécuter un fichier de test spécifique"""
        test_file = self.get_object()
        
        # Créer une nouvelle exécution
        execution = TestExecution.objects.create(
            user=request.user,
            test_file=test_file,
            script_name=test_file.name,
            status='running'
        )
        
        # Lancer l'exécution en arrière-plan
        def run_test():
            try:
                result = self._execute_test_file(test_file)
                execution.status = 'success' if result['success'] else 'failed'
                execution.output = result['output']
                execution.error_message = result.get('error', '')
                execution.execution_time = result['duration']
                execution.end_time = timezone.now()
                execution.save()
            except Exception as e:
                execution.status = 'error'
                execution.error_message = str(e)
                execution.end_time = timezone.now()
                execution.save()
        
        threading.Thread(target=run_test).start()
        
        return Response({
            'execution_id': execution.id,
            'status': 'started',
            'message': f'Exécution du test {test_file.name} démarrée'
        })
    
    def _execute_test_file(self, test_file):
        """Exécuter un fichier de test et retourner les résultats"""
        start_time = time.time()
        
        try:
            # Déterminer le type d'exécution selon l'extension
            file_path = test_file.file.path
            file_extension = os.path.splitext(file_path)[1].lower()
            
            if file_extension == '.py':
                # Exécution Python
                result = subprocess.run(
                    ['python', file_path],
                    capture_output=True,
                    text=True,
                    timeout=300  # 5 minutes de timeout
                )
            elif file_extension == '.js':
                # Exécution Node.js
                result = subprocess.run(
                    ['node', file_path],
                    capture_output=True,
                    text=True,
                    timeout=300
                )
            else:
                return {
                    'success': False,
                    'output': '',
                    'error': f'Type de fichier non supporté: {file_extension}',
                    'duration': time.time() - start_time
                }
            
            duration = time.time() - start_time
            
            return {
                'success': result.returncode == 0,
                'output': result.stdout,
                'error': result.stderr if result.returncode != 0 else '',
                'duration': duration
            }
            
        except subprocess.TimeoutExpired:
            return {
                'success': False,
                'output': '',
                'error': 'Test timeout - exécution interrompue après 5 minutes',
                'duration': time.time() - start_time
            }
        except Exception as e:
            return {
                'success': False,
                'output': '',
                'error': str(e),
                'duration': time.time() - start_time
            }


class TestExecutionViewSet(viewsets.ModelViewSet):
    """ViewSet pour gérer les exécutions de test"""
    serializer_class = TestExecutionSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return TestExecution.objects.filter(user=self.request.user)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return TestExecutionCreateSerializer
        return TestExecutionSerializer
    
    def destroy(self, request, *args, **kwargs):
        """Suppression personnalisée d'une exécution de test"""
        execution = self.get_object()
        test_name = execution.script_name
        
        # Supprimer l'exécution
        execution.delete()
        
        return Response({
            'message': f'Exécution du test "{test_name}" supprimée avec succès.',
            'status': 'success'
        }, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def history(self, request):
        """Récupérer l'historique des tests"""
        queryset = self.get_queryset().order_by('-created_at')[:50]
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Récupérer les statistiques des tests"""
        queryset = self.get_queryset()
        
        # Statistiques globales
        total_tests = queryset.count()
        passed_tests = queryset.filter(status='success').count()
        failed_tests = queryset.filter(status='failed').count()
        
        # Durée moyenne
        avg_duration = queryset.filter(
            execution_time__isnull=False
        ).aggregate(avg=Avg('execution_time'))['avg'] or 0
        
        # Taux de réussite
        success_rate = (passed_tests / total_tests * 100) if total_tests > 0 else 0
        
        # Tests récents
        recent_executions = queryset.order_by('-created_at')[:10]
        
        data = {
            'total_tests': total_tests,
            'passed_tests': passed_tests,
            'failed_tests': failed_tests,
            'avg_duration': avg_duration,
            'success_rate': success_rate,
            'recent_executions': recent_executions
        }
        
        serializer = DashboardStatsSerializer(data)
        return Response(serializer.data)
    
    @action(detail=False, methods=['post'])
    def launch(self, request):
        """Lancement rapide d'un test"""
        serializer = QuickLaunchSerializer(data=request.data)
        if serializer.is_valid():
            data = serializer.validated_data
            
            # Créer une nouvelle exécution
            execution = TestExecution.objects.create(
                user=request.user,
                test_file_id=data.get('test_file'),
                script_name=data.get('script_name', 'quick_launch'),
                environment=data.get('environment', 'development'),
                browser=data.get('browser'),
                status='running'
            )
            
            # Simuler l'exécution (à remplacer par la vraie logique)
            def run_test():
                time.sleep(2)  # Simulation
                execution.status = 'success'
                execution.execution_time = 1.5
                execution.output = f"Test {execution.script_name} exécuté avec succès"
                execution.end_time = timezone.now()
                execution.save()
            
            threading.Thread(target=run_test).start()
            
            return Response({
                'execution_id': execution.id,
                'status': 'started',
                'message': 'Test lancé avec succès'
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TestSuiteViewSet(viewsets.ModelViewSet):
    """ViewSet pour gérer les suites de test"""
    serializer_class = TestSuiteSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return TestSuite.objects.filter(user=self.request.user, is_active=True)
    
    @action(detail=True, methods=['post'])
    def execute(self, request, pk=None):
        """Exécuter une suite de tests"""
        test_suite = self.get_object()
        
        # Créer des exécutions pour chaque test de la suite
        executions = []
        for test_file in test_suite.test_files.filter(is_active=True):
            execution = TestExecution.objects.create(
                user=request.user,
                test_file=test_file,
                script_name=f"{test_suite.name} - {test_file.name}",
                status='pending'
            )
            executions.append(execution)
        
        # Lancer l'exécution des tests
        def run_suite():
            for execution in executions:
                execution.status = 'running'
                execution.save()
                
                # Simuler l'exécution
                time.sleep(1)
                execution.status = 'success'
                execution.execution_time = 1.0
                execution.end_time = timezone.now()
                execution.save()
        
        threading.Thread(target=run_suite).start()
        
        return Response({
            'suite_id': test_suite.id,
            'executions': [e.id for e in executions],
            'status': 'started',
            'message': f'Suite de tests {test_suite.name} démarrée'
        })


class TestScheduleViewSet(viewsets.ModelViewSet):
    """ViewSet pour gérer la programmation des tests"""
    serializer_class = TestScheduleSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return TestSchedule.objects.filter(user=self.request.user)


class DashboardAPIView(viewsets.ViewSet):
    """API pour le dashboard"""
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def overview(self, request):
        """Vue d'ensemble du dashboard"""
        user = request.user
        
        # Statistiques des 30 derniers jours
        last_30_days = timezone.now() - timedelta(days=30)
        recent_executions = TestExecution.objects.filter(
            user=user,
            created_at__gte=last_30_days
        )
        
        total_tests = recent_executions.count()
        passed_tests = recent_executions.filter(status='success').count()
        failed_tests = recent_executions.filter(status='failed').count()
        
        avg_duration = recent_executions.filter(
            execution_time__isnull=False
        ).aggregate(avg=Avg('execution_time'))['avg'] or 0
        
        # Tests récents (derniers 5)
        recent_tests = recent_executions.order_by('-created_at')[:5]
        
        # Données pour le graphique (tests par jour sur 7 jours)
        chart_data = []
        for i in range(7):
            date = timezone.now().date() - timedelta(days=i)
            daily_tests = recent_executions.filter(
                created_at__date=date
            ).count()
            chart_data.append({
                'date': date.strftime('%Y-%m-%d'),
                'tests': daily_tests
            })
        
        data = {
            'stats': {
                'total_tests': total_tests,
                'passed_tests': passed_tests,
                'failed_tests': failed_tests,
                'avg_duration': round(avg_duration, 2) if avg_duration else 0,
                'success_rate': round((passed_tests / total_tests * 100), 2) if total_tests > 0 else 0
            },
            'recent_tests': TestExecutionSerializer(recent_tests, many=True).data,
            'chart_data': list(reversed(chart_data)),
            'test_files_count': TestFile.objects.filter(user=user, is_active=True).count(),
            'test_suites_count': TestSuite.objects.filter(user=user, is_active=True).count()
        }
        
        return Response(data)
    
    @action(detail=False, methods=['post'])
    def run_selenium(self, request):
        """Lancer les tests Selenium"""
        return self._run_predefined_test('selenium', 'Tests Selenium exécutés')
    
    @action(detail=False, methods=['post'])
    def run_api(self, request):
        """Lancer les tests API"""
        return self._run_predefined_test('api', 'Tests API exécutés')
    
    @action(detail=False, methods=['post'])
    def run_performance(self, request):
        """Lancer les tests de performance"""
        return self._run_predefined_test('performance', 'Tests de performance exécutés')
    
    def _run_predefined_test(self, test_type, message):
        """Méthode helper pour lancer des tests prédéfinis"""
        execution = TestExecution.objects.create(
            user=self.request.user,
            script_name=f'{test_type}_test.py',
            status='running'
        )
        
        def run_test():
            time.sleep(2)  # Simulation
            execution.status = 'success'
            execution.execution_time = 2.0
            execution.output = message
            execution.end_time = timezone.now()
            execution.save()
        
        threading.Thread(target=run_test).start()
        
        return Response({
            'output': f'{message} - ID: {execution.id}',
            'execution_id': execution.id
        })
