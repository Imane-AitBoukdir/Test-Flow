from rest_framework import serializers
from .models import TestFile, TestExecution, TestSuite, TestSchedule
import os


class TestFileSerializer(serializers.ModelSerializer):
    file_size = serializers.SerializerMethodField()
    file_extension = serializers.SerializerMethodField()
    
    class Meta:
        model = TestFile
        fields = [
            'id', 'name', 'file', 'file_type', 'description', 
            'created_at', 'updated_at', 'is_active', 
            'file_size', 'file_extension'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_file_size(self, obj):
        """Retourne la taille du fichier en bytes"""
        if obj.file:
            try:
                return obj.file.size
            except:
                return 0
        return 0
    
    def get_file_extension(self, obj):
        """Retourne l'extension du fichier"""
        if obj.file:
            return os.path.splitext(obj.file.name)[1]
        return ''
    
    def create(self, validated_data):
        # Associer automatiquement l'utilisateur connecté
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class TestFileUploadSerializer(serializers.ModelSerializer):
    """Serializer spécialisé pour l'upload de fichiers"""
    
    class Meta:
        model = TestFile
        fields = ['name', 'file', 'file_type', 'description']
    
    def validate_file(self, value):
        """Validation du fichier uploadé"""
        # Vérifier l'extension
        allowed_extensions = ['.py', '.js', '.json', '.yml', '.yaml', '.txt']
        file_extension = os.path.splitext(value.name)[1].lower()
        
        if file_extension not in allowed_extensions:
            raise serializers.ValidationError(
                f"Extension de fichier non autorisée. Extensions autorisées: {', '.join(allowed_extensions)}"
            )
        
        # Vérifier la taille (max 10MB)
        max_size = 10 * 1024 * 1024  # 10MB
        if value.size > max_size:
            raise serializers.ValidationError(
                "La taille du fichier ne peut pas dépasser 10MB."
            )
        
        return value
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class TestExecutionSerializer(serializers.ModelSerializer):
    duration_ms = serializers.ReadOnlyField()
    test_file_name = serializers.SerializerMethodField()
    
    class Meta:
        model = TestExecution
        fields = [
            'id', 'test_file', 'script_name', 'status', 
            'start_time', 'end_time', 'execution_time', 'duration_ms',
            'output', 'error_message', 'assertions_passed', 
            'assertions_failed', 'test_coverage', 'environment', 
            'browser', 'created_at', 'test_file_name'
        ]
        read_only_fields = [
            'id', 'start_time', 'end_time', 'execution_time', 
            'duration_ms', 'created_at'
        ]
    
    def get_test_file_name(self, obj):
        """Retourne le nom du fichier de test si disponible"""
        if obj.test_file:
            return obj.test_file.name
        return obj.script_name
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class TestExecutionCreateSerializer(serializers.ModelSerializer):
    """Serializer pour créer une nouvelle exécution de test"""
    
    class Meta:
        model = TestExecution
        fields = ['test_file', 'script_name', 'environment', 'browser']
    
    def validate(self, attrs):
        """Vérifier qu'au moins test_file ou script_name est fourni"""
        if not attrs.get('test_file') and not attrs.get('script_name'):
            raise serializers.ValidationError(
                "Vous devez fournir soit un fichier de test soit un nom de script."
            )
        return attrs
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class TestSuiteSerializer(serializers.ModelSerializer):
    test_files_count = serializers.SerializerMethodField()
    test_files_details = TestFileSerializer(source='test_files', many=True, read_only=True)
    
    class Meta:
        model = TestSuite
        fields = [
            'id', 'name', 'description', 'test_files', 'test_files_details',
            'test_files_count', 'parallel_execution', 'max_retries', 
            'timeout', 'created_at', 'updated_at', 'is_active'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_test_files_count(self, obj):
        """Retourne le nombre de fichiers de test dans la suite"""
        return obj.test_files.count()
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        test_files = validated_data.pop('test_files', [])
        
        test_suite = super().create(validated_data)
        test_suite.test_files.set(test_files)
        
        return test_suite


class TestScheduleSerializer(serializers.ModelSerializer):
    test_suite_name = serializers.SerializerMethodField()
    test_file_name = serializers.SerializerMethodField()
    
    class Meta:
        model = TestSchedule
        fields = [
            'id', 'name', 'test_suite', 'test_file', 'frequency', 
            'scheduled_time', 'cron_expression', 'is_active', 
            'last_run', 'next_run', 'created_at', 'updated_at',
            'test_suite_name', 'test_file_name'
        ]
        read_only_fields = ['id', 'last_run', 'next_run', 'created_at', 'updated_at']
    
    def get_test_suite_name(self, obj):
        """Retourne le nom de la suite de test si disponible"""
        if obj.test_suite:
            return obj.test_suite.name
        return None
    
    def get_test_file_name(self, obj):
        """Retourne le nom du fichier de test si disponible"""
        if obj.test_file:
            return obj.test_file.name
        return None
    
    def validate(self, attrs):
        """Vérifier qu'au moins test_suite ou test_file est fourni"""
        if not attrs.get('test_suite') and not attrs.get('test_file'):
            raise serializers.ValidationError(
                "Vous devez fournir soit une suite de tests soit un fichier de test."
            )
        
        # Validation pour cron expression si frequency est custom
        if attrs.get('frequency') == 'custom' and not attrs.get('cron_expression'):
            raise serializers.ValidationError(
                "Une expression cron est requise pour une fréquence personnalisée."
            )
        
        return attrs
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class DashboardStatsSerializer(serializers.Serializer):
    """Serializer pour les statistiques du dashboard"""
    total_tests = serializers.IntegerField()
    passed_tests = serializers.IntegerField()
    failed_tests = serializers.IntegerField()
    avg_duration = serializers.FloatField()
    success_rate = serializers.FloatField()
    recent_executions = TestExecutionSerializer(many=True)


class QuickLaunchSerializer(serializers.Serializer):
    """Serializer pour le lancement rapide de tests"""
    test_file = serializers.UUIDField(required=False)
    script_name = serializers.CharField(max_length=255, required=False)
    environment = serializers.CharField(max_length=100, default='development')
    browser = serializers.CharField(max_length=50, required=False)
    
    def validate(self, attrs):
        if not attrs.get('test_file') and not attrs.get('script_name'):
            raise serializers.ValidationError(
                "Vous devez fournir soit un fichier de test soit un nom de script."
            )
        return attrs
