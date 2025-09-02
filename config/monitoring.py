"""
Настройки мониторинга для приложения AI Chat.
Включает интеграцию с Sentry и базовый сбор метрик.
"""
import os
import logging
import time
from functools import wraps

# Настройка базового логирования
logger = logging.getLogger('ai_chat.monitoring')

# Флаг для отключения мониторинга в тестовом режиме
DISABLE_MONITORING = os.getenv('DISABLE_MONITORING', 'False') == 'True'


def initialize_sentry():
    """
    Инициализирует Sentry для отслеживания ошибок.
    Должен вызываться в settings.py
    """
    if DISABLE_MONITORING:
        logger.info("Мониторинг Sentry отключен")
        return
        
    try:
        import sentry_sdk
        from sentry_sdk.integrations.django import DjangoIntegration
        
        sentry_dsn = os.getenv('SENTRY_DSN')
        if not sentry_dsn:
            logger.warning("SENTRY_DSN не настроен, мониторинг ошибок отключен")
            return
            
        # Инициализация Sentry с интеграцией Django
        sentry_sdk.init(
            dsn=sentry_dsn,
            integrations=[DjangoIntegration()],
            
            # Отправлять информацию о пользователе с ошибками
            send_default_pii=True,
            
            # Настройки среды
            environment=os.getenv('ENVIRONMENT', 'development'),
            release=os.getenv('RELEASE', 'local'),
            
            # Настройки трассировки производительности
            traces_sample_rate=float(os.getenv('SENTRY_TRACES_SAMPLE_RATE', '0.1')),
            profiles_sample_rate=float(os.getenv('SENTRY_PROFILES_SAMPLE_RATE', '0.1')),
        )
        
        logger.info("Sentry успешно инициализирован")
    except ImportError:
        logger.warning("Sentry SDK не установлен. Выполните pip install sentry-sdk")
    except Exception as e:
        logger.exception(f"Ошибка при инициализации Sentry: {e}")


# Декоратор для измерения времени выполнения функций
def measure_execution_time(func=None, *, name=None):
    """
    Декоратор для измерения времени выполнения функций и отправки метрик.
    
    Args:
        func: Декорируемая функция
        name: Опциональное имя для метрики
    """
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            metric_name = name or f.__qualname__
            start_time = time.time()
            
            try:
                result = f(*args, **kwargs)
                duration = time.time() - start_time
                
                # Логирование времени выполнения
                logger.debug(f"Execution time for {metric_name}: {duration:.4f}s")
                
                # Здесь можно добавить отправку метрики в систему мониторинга
                # например, в StatsD, Prometheus и т.д.
                
                return result
            except Exception as e:
                duration = time.time() - start_time
                logger.error(f"Error in {metric_name} after {duration:.4f}s: {e}")
                raise
                
        return wrapper
        
    if func is None:
        return decorator
    return decorator(func)


# Функция для отслеживания пользовательских событий
def track_user_event(user_id, event_name, properties=None):
    """
    Отслеживает пользовательское событие для аналитики.
    
    Args:
        user_id: ID пользователя
        event_name: Название события
        properties: Дополнительные свойства события
    """
    if DISABLE_MONITORING:
        return
        
    if properties is None:
        properties = {}
    
    # Логирование события
    logger.info(f"USER_EVENT: {event_name} - User: {user_id} - Props: {properties}")
    
    # Здесь можно добавить интеграцию с сервисами аналитики
    # например, Mixpanel, Amplitude, Google Analytics и т.д.
