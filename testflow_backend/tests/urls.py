from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    TestFileViewSet, TestExecutionViewSet, TestSuiteViewSet, 
    TestScheduleViewSet, DashboardAPIView
)

# Créer le router pour les ViewSets
router = DefaultRouter()
router.register(r'files', TestFileViewSet, basename='testfile')
router.register(r'executions', TestExecutionViewSet, basename='testexecution')
router.register(r'suites', TestSuiteViewSet, basename='testsuite')
router.register(r'schedules', TestScheduleViewSet, basename='testschedule')

# URLs pour l'app tests
urlpatterns = [
    # API routes avec le router
    path('', include(router.urls)),
    
    # Routes spécifiques du dashboard
    path('dashboard/overview/', DashboardAPIView.as_view({'get': 'overview'}), name='dashboard-overview'),
    path('dashboard/run-selenium/', DashboardAPIView.as_view({'post': 'run_selenium'}), name='run-selenium'),
    path('dashboard/run-api/', DashboardAPIView.as_view({'post': 'run_api'}), name='run-api'),
    path('dashboard/run-performance/', DashboardAPIView.as_view({'post': 'run_performance'}), name='run-performance'),
    
    # Routes alternatives pour compatibilité avec le frontend existant
    path('history/', TestExecutionViewSet.as_view({'get': 'history'}), name='test-history'),
    path('launch/', TestExecutionViewSet.as_view({'post': 'launch'}), name='test-launch'),
    path('stats/', TestExecutionViewSet.as_view({'get': 'stats'}), name='test-stats'),
]
