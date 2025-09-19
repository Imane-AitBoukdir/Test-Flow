from django.contrib import admin
from .models import TestFile, TestExecution, TestSuite, TestSchedule


@admin.register(TestFile)
class TestFileAdmin(admin.ModelAdmin):
    list_display = ['name', 'user', 'file_type', 'created_at', 'is_active']
    list_filter = ['file_type', 'is_active', 'created_at']
    search_fields = ['name', 'user__email', 'description']
    readonly_fields = ['id', 'created_at', 'updated_at']
    
    fieldsets = (
        (None, {
            'fields': ('name', 'user', 'file', 'file_type', 'description')
        }),
        ('Métadonnées', {
            'fields': ('id', 'created_at', 'updated_at', 'is_active'),
            'classes': ('collapse',)
        }),
    )


@admin.register(TestExecution)
class TestExecutionAdmin(admin.ModelAdmin):
    list_display = ['script_name', 'user', 'status', 'execution_time', 'created_at']
    list_filter = ['status', 'environment', 'browser', 'created_at']
    search_fields = ['script_name', 'user__email', 'output']
    readonly_fields = ['id', 'start_time', 'end_time', 'duration_ms', 'created_at']
    
    fieldsets = (
        (None, {
            'fields': ('user', 'test_file', 'script_name', 'status')
        }),
        ('Timing', {
            'fields': ('start_time', 'end_time', 'execution_time', 'duration_ms')
        }),
        ('Résultats', {
            'fields': ('output', 'error_message', 'assertions_passed', 'assertions_failed', 'test_coverage')
        }),
        ('Environnement', {
            'fields': ('environment', 'browser')
        }),
        ('Métadonnées', {
            'fields': ('id', 'created_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(TestSuite)
class TestSuiteAdmin(admin.ModelAdmin):
    list_display = ['name', 'user', 'test_files_count', 'parallel_execution', 'created_at', 'is_active']
    list_filter = ['parallel_execution', 'is_active', 'created_at']
    search_fields = ['name', 'user__email', 'description']
    readonly_fields = ['id', 'created_at', 'updated_at', 'test_files_count']
    filter_horizontal = ['test_files']
    
    def test_files_count(self, obj):
        return obj.test_files.count()
    test_files_count.short_description = 'Nombre de fichiers'
    
    fieldsets = (
        (None, {
            'fields': ('name', 'user', 'description', 'test_files')
        }),
        ('Configuration', {
            'fields': ('parallel_execution', 'max_retries', 'timeout')
        }),
        ('Métadonnées', {
            'fields': ('id', 'created_at', 'updated_at', 'is_active', 'test_files_count'),
            'classes': ('collapse',)
        }),
    )


@admin.register(TestSchedule)
class TestScheduleAdmin(admin.ModelAdmin):
    list_display = ['name', 'user', 'frequency', 'scheduled_time', 'is_active', 'last_run', 'next_run']
    list_filter = ['frequency', 'is_active', 'created_at']
    search_fields = ['name', 'user__email']
    readonly_fields = ['id', 'last_run', 'next_run', 'created_at', 'updated_at']
    
    fieldsets = (
        (None, {
            'fields': ('name', 'user', 'test_suite', 'test_file')
        }),
        ('Planification', {
            'fields': ('frequency', 'scheduled_time', 'cron_expression')
        }),
        ('État', {
            'fields': ('is_active', 'last_run', 'next_run')
        }),
        ('Métadonnées', {
            'fields': ('id', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
