"""
Конфигурация приложения пользователей.
"""
from django.apps import AppConfig


class UsersConfig(AppConfig):
    """
    Конфигурация приложения users.
    """
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'users'
    verbose_name = 'Пользователи'
    
    def ready(self):
        """
        Инициализация приложения и подключение сигналов.
        """
        # Импортируем сигналы (если они будут добавлены в будущем)
        try:
            import users.signals  # noqa
        except ImportError:
            pass
