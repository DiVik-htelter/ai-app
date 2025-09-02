"""
Конфигурация приложения чатов.
"""
from django.apps import AppConfig


class ChatsConfig(AppConfig):
    """
    Конфигурация приложения chats.
    """
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'chats'
    verbose_name = 'Чаты'
    
    def ready(self):
        """
        Инициализация приложения и подключение сигналов.
        """
        try:
            import chats.signals  # noqa
        except ImportError:
            pass
