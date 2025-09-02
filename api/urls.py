"""
URL-маршруты для API AI Chat приложения.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)

from .views import (
    UserViewSet, ChatViewSet, MessageViewSet, 
    ChatSharingViewSet, RegisterView, LogoutView
)
from .analytics import track_event, get_user_analytics, get_system_health

# Создаем роутер и регистрируем ViewSets
router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'chats', ChatViewSet, basename='chat')
router.register(r'messages', MessageViewSet, basename='message')
router.register(r'sharing', ChatSharingViewSet, basename='chatsharing')

urlpatterns = [
    # Маршруты для JWT-аутентификации
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('token/verify/', TokenVerifyView.as_view(), name='token_verify'),
    
    # Регистрация нового пользователя
    path('register/', RegisterView.as_view(), name='register'),
    
    # Выход из системы (блокировка токена)
    path('logout/', LogoutView.as_view(), name='auth_logout'),
    
    # Эндпоинты для аналитики и мониторинга
    path('analytics/events/', track_event, name='analytics_events'),
    path('analytics/user/', get_user_analytics, name='user_analytics'),
    path('analytics/system/health/', get_system_health, name='system_health'),
    
    # Включаем маршруты из роутера
    path('', include(router.urls)),
]
