"""
API для сбора и обработки аналитических данных в AI Chat проекте.
"""
import json
import logging
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from config.monitoring import track_user_event, measure_execution_time

logger = logging.getLogger('ai_chat.analytics')


@csrf_exempt
@api_view(['POST'])
@permission_classes([IsAuthenticated])
@measure_execution_time(name="analytics_event_api")
def track_event(request):
    """
    API-эндпоинт для отслеживания пользовательских событий с фронтенда.
    
    Принимает события в формате:
    {
        "category": "chat",
        "action": "send_message",
        "properties": {
            "chat_id": "123",
            "message_length": 140
        },
        "timestamp": "2023-06-01T12:00:00Z"
    }
    """
    try:
        # Получаем данные события
        data = request.data
        
        # Валидируем обязательные поля
        required_fields = ['category', 'action']
        for field in required_fields:
            if field not in data:
                return Response(
                    {'error': f'Missing required field: {field}'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        # Получаем параметры события
        category = data['category']
        action = data['action']
        properties = data.get('properties', {})
        
        # Добавляем информацию о пользователе
        user_id = request.user.id
        username = request.user.username
        properties.update({
            'user_id': user_id,
            'username': username,
            'client_ip': request.META.get('REMOTE_ADDR'),
            'user_agent': request.META.get('HTTP_USER_AGENT'),
        })
        
        # Отслеживаем событие через систему мониторинга
        track_user_event(user_id, f"{category}.{action}", properties)
        
        # Логируем событие
        logger.info(
            f"Analytics event: user={user_id}, category={category}, action={action}",
            extra={
                'user_id': user_id,
                'category': category,
                'action': action,
                'properties': json.dumps(properties)
            }
        )
        
        return Response({'status': 'success'})
        
    except Exception as e:
        logger.error(f"Error tracking analytics event: {e}")
        return Response(
            {'error': 'Internal server error'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@measure_execution_time(name="get_user_analytics")
def get_user_analytics(request):
    """
    Получение аналитики по действиям пользователя.
    Возвращает статистику использования чата пользователем.
    """
    try:
        user = request.user
        
        # Собираем статистику пользователя
        stats = {
            'user_id': user.id,
            'username': user.username,
            'chats_count': user.chats_count,
            'messages_count': user.messages_count,
            'account_age_days': (timezone.now() - user.date_joined).days,
            'last_login': user.last_login.isoformat() if user.last_login else None,
        }
        
        # Собираем дополнительную статистику по чатам пользователя
        chat_stats = []
        for chat in user.chats.all():
            messages = chat.messages.all()
            
            # Определяем типы сообщений
            user_messages_count = messages.filter(role='user').count()
            assistant_messages_count = messages.filter(role='assistant').count()
            
            chat_stats.append({
                'chat_id': chat.id,
                'chat_name': chat.name,
                'created_at': chat.created_at.isoformat(),
                'messages_count': messages.count(),
                'user_messages_count': user_messages_count,
                'assistant_messages_count': assistant_messages_count,
                'model': chat.model,
            })
        
        stats['chats'] = chat_stats
        
        return Response(stats)
        
    except Exception as e:
        logger.error(f"Error getting user analytics: {e}")
        return Response(
            {'error': 'Failed to retrieve analytics data'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
@measure_execution_time(name="get_system_health")
def get_system_health(request):
    """
    API-эндпоинт для проверки состояния системы.
    Возвращает базовую информацию о состоянии системы.
    """
    from django.db import connection
    
    # Проверяем, имеет ли пользователь права администратора
    if not request.user.is_staff:
        return Response(
            {'error': 'Permission denied. Staff access required.'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    try:
        # Проверка соединения с базой данных
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            db_status = "connected"
    except Exception:
        db_status = "error"
        
    # Формируем ответ с информацией о состоянии системы
    health_data = {
        'status': 'operational',
        'timestamp': timezone.now().isoformat(),
        'components': {
            'database': db_status,
            # Здесь можно добавить проверки других компонентов
            # например, Redis, внешние API и т.д.
        },
        'version': '1.0.0',  # Версию приложения можно хранить в settings
    }
    
    return Response(health_data)
