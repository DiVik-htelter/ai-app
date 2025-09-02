"""
Представления API для AI Chat приложения.
"""
from django.contrib.auth import get_user_model
from rest_framework import viewsets, permissions, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from chats.models import Chat, Message, ChatSharing
from .serializers import (
    UserSerializer, RegisterSerializer, ChatSerializer,
    ChatListSerializer, MessageSerializer, ChatSharingSerializer
)
from .permissions import IsOwnerOrReadOnly, IsOwnerOrShared

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """
    API endpoint для регистрации новых пользователей.
    """
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = RegisterSerializer


class LogoutView(APIView):
    """
    API endpoint для выхода из системы (блокировки JWT токена).
    """
    permission_classes = (permissions.IsAuthenticated,)
    
    def post(self, request):
        try:
            refresh_token = request.data["refresh_token"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({"detail": "Успешный выход из системы."}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class UserViewSet(viewsets.ModelViewSet):
    """
    API endpoint для просмотра и редактирования пользовательских данных.
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_queryset(self):
        """
        Обычным пользователям доступен только свой профиль,
        администраторам - все профили.
        """
        user = self.request.user
        if user.is_staff:
            return User.objects.all()
        return User.objects.filter(id=user.id)
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """
        Возвращает данные текущего пользователя.
        """
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)


class ChatViewSet(viewsets.ModelViewSet):
    """
    API endpoint для управления чатами.
    """
    serializer_class = ChatSerializer
    permission_classes = (permissions.IsAuthenticated, IsOwnerOrShared,)
    
    def get_queryset(self):
        """
        Возвращает чаты текущего пользователя и те,
        к которым у него есть доступ через общий доступ.
        """
        user = self.request.user
        # Собственные чаты пользователя
        own_chats = Chat.objects.filter(user=user)
        
        # Чаты, к которым есть доступ через общий доступ
        shared_chat_ids = ChatSharing.objects.filter(user=user).values_list('chat_id', flat=True)
        shared_chats = Chat.objects.filter(id__in=shared_chat_ids)
        
        # Объединяем и сортируем по дате обновления
        return (own_chats | shared_chats).distinct().order_by('-updated_at')
    
    def get_serializer_class(self):
        """
        Использует разные сериализаторы для списка и детального представления.
        """
        if self.action == 'list':
            return ChatListSerializer
        return ChatSerializer
    
    @action(detail=True, methods=['post'])
    def add_message(self, request, pk=None):
        """
        Добавляет новое сообщение в чат.
        """
        chat = self.get_object()
        serializer = MessageSerializer(data=request.data)
        
        if serializer.is_valid():
            message = chat.add_message(
                content=serializer.validated_data['content'],
                role=serializer.validated_data.get('role', 'user'),
                metadata=serializer.validated_data.get('metadata', {})
            )
            return Response(MessageSerializer(message).data, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def toggle_favorite(self, request, pk=None):
        """
        Переключает статус избранного чата.
        """
        chat = self.get_object()
        chat.is_favorite = not chat.is_favorite
        chat.save(update_fields=['is_favorite'])
        return Response({"is_favorite": chat.is_favorite})
    
    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """
        Возвращает сообщения чата с пагинацией.
        """
        chat = self.get_object()
        messages = chat.messages.all().order_by('-created_at')
        
        page = self.paginate_queryset(messages)
        if page is not None:
            serializer = MessageSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)


class ChatSharingViewSet(viewsets.ModelViewSet):
    """
    API endpoint для управления общим доступом к чатам.
    """
    serializer_class = ChatSharingSerializer
    permission_classes = (permissions.IsAuthenticated, IsOwnerOrReadOnly,)
    
    def get_queryset(self):
        """
        Возвращает только записи общего доступа для чатов текущего пользователя.
        """
        user = self.request.user
        return ChatSharing.objects.filter(chat__user=user)
    
    def perform_create(self, serializer):
        """
        Привязывает чат к текущему пользователю при создании.
        """
        serializer.save()


class MessageViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint для просмотра сообщений (только чтение).
    """
    serializer_class = MessageSerializer
    permission_classes = (permissions.IsAuthenticated, IsOwnerOrShared,)
    
    def get_queryset(self):
        """
        Возвращает сообщения из чатов пользователя и чатов с общим доступом.
        """
        user = self.request.user
        
        # Собственные чаты пользователя
        own_chat_ids = Chat.objects.filter(user=user).values_list('id', flat=True)
        
        # Чаты с общим доступом
        shared_chat_ids = ChatSharing.objects.filter(user=user).values_list('chat_id', flat=True)
        
        # Все доступные чаты
        accessible_chat_ids = list(own_chat_ids) + list(shared_chat_ids)
        
        return Message.objects.filter(chat_id__in=accessible_chat_ids)
