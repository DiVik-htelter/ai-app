"""
Пользовательские классы разрешений для API.
"""
from rest_framework import permissions

from chats.models import ChatSharing


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Разрешение, позволяющее только владельцам объекта редактировать его.
    """
    
    def has_object_permission(self, request, view, obj):
        # Разрешаем GET, HEAD, OPTIONS для всех пользователей
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Разрешаем запись только владельцу объекта
        return obj.user == request.user


class IsOwnerOrShared(permissions.BasePermission):
    """
    Разрешение для чатов, позволяющее доступ владельцам и пользователям 
    с общим доступом соответствующего уровня.
    """
    
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Владелец чата имеет полный доступ
        if hasattr(obj, 'user') and obj.user == user:
            return True
        
        # Если объект - чат
        if hasattr(obj, 'user') and obj.__class__.__name__ == 'Chat':
            # Проверяем наличие доступа через общий доступ
            try:
                sharing = ChatSharing.objects.get(chat=obj, user=user)
                # Полный доступ для уровня 'admin'
                if sharing.permission == 'admin':
                    return True
                # Для уровня 'write' - доступ на изменение, но не на удаление
                elif sharing.permission == 'write':
                    return request.method != 'DELETE'
                # Для уровня 'read' - только безопасные методы
                else:
                    return request.method in permissions.SAFE_METHODS
            except ChatSharing.DoesNotExist:
                return False
                
        # Если объект - сообщение, проверяем доступ к его чату
        if hasattr(obj, 'chat'):
            chat = obj.chat
            if chat.user == user:
                return True
            
            try:
                sharing = ChatSharing.objects.get(chat=chat, user=user)
                if sharing.permission == 'admin':
                    return True
                elif sharing.permission == 'write':
                    # Пользователь с правами 'write' может создавать и читать сообщения,
                    # но не удалять их
                    return request.method != 'DELETE'
                else:
                    return request.method in permissions.SAFE_METHODS
            except ChatSharing.DoesNotExist:
                return False
        
        return False
