"""
WSGI конфигурация для проекта AI Chat API.

Она предоставляет WSGI-совместимый интерфейс для веб-серверов.
"""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

application = get_wsgi_application()
