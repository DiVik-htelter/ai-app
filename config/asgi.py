"""
ASGI конфигурация для AI Chat проекта.

Поддерживает как HTTP, так и WebSocket соединения.
Включает аутентификацию для WebSocket соединений.

Для подробной информации:
https://docs.djangoproject.com/en/4.2/howto/deployment/asgi/
https://channels.readthedocs.io/en/latest/
"""

import os
import logging
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from channels.security.websocket import AllowedHostsOriginValidator

# Настройка окружения Django перед импортом моделей
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

# Получение стандартного ASGI приложения Django для HTTP запросов
django_asgi_app = get_asgi_application()

# Импорт WebSocket маршрутов после инициализации Django
import chats.routing  # noqa

logger = logging.getLogger('ai_chat.asgi')

try:
    # Конфигурация приложения с поддержкой разных протоколов
    application = ProtocolTypeRouter({
        # HTTP запросы обрабатываются Django
        'http': django_asgi_app,
        
        # WebSocket запросы проходят через дополнительные middleware
        'websocket': AllowedHostsOriginValidator(
            AuthMiddlewareStack(
                URLRouter(
                    chats.routing.websocket_urlpatterns
                )
            )
        ),
    })
    logger.info('ASGI application успешно инициализирован с WebSocket поддержкой')
except Exception as e:
    logger.error(f'Ошибка при инициализации ASGI application: {e}')
    # Fallback на стандартное Django ASGI приложение в случае ошибки
    application = django_asgi_app
