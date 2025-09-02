"""
Сериализаторы для API AI Chat приложения.
"""
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from users.models import UserProfile
from chats.models import Chat, Message, ChatSharing

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Сериализатор для профиля пользователя.
    """
    class Meta:
        model = UserProfile
        fields = ('avatar', 'phone_number', 'telegram', 'interface_theme', 
                  'is_searchable', 'show_online_status')
        read_only_fields = ('user',)


class UserSerializer(serializers.ModelSerializer):
    """
    Сериализатор для пользовательских данных.
    """
    profile = UserProfileSerializer(required=False)
    
    class Meta:
        model = User
        fields = ('id', 'email', 'username', 'first_name', 'last_name', 
                  'bio', 'settings', 'profile', 'chats_count', 'messages_count')
        read_only_fields = ('id', 'email', 'chats_count', 'messages_count')
    
    def update(self, instance, validated_data):
        """
        Обновляет пользовательские данные включая вложенный профиль.
        """
        profile_data = validated_data.pop('profile', None)
        # Обновляем основные поля пользователя
        user = super().update(instance, validated_data)
        
        # Обновляем профиль, если данные предоставлены
        if profile_data and hasattr(user, 'profile'):
            profile_serializer = UserProfileSerializer(
                user.profile, data=profile_data, partial=True
            )
            profile_serializer.is_valid(raise_exception=True)
            profile_serializer.save()
        
        return user


class RegisterSerializer(serializers.ModelSerializer):
    """
    Сериализатор для регистрации новых пользователей.
    """
    password = serializers.CharField(
        write_only=True, required=True, validators=[validate_password]
    )
    password2 = serializers.CharField(write_only=True, required=True)
    
    class Meta:
        model = User
        fields = ('email', 'username', 'password', 'password2', 
                  'first_name', 'last_name')
    
    def validate(self, attrs):
        """
        Проверяет, что пароли совпадают и email уникален.
        """
        if attrs['password'] != attrs['password2']:
            raise ValidationError({"password": "Пароли не совпадают."})
        
        return attrs
    
    def create(self, validated_data):
        """
        Создает нового пользователя с зашифрованным паролем и профилем.
        """
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        
        # Создаем профиль для пользователя
        UserProfile.objects.create(user=user)
        
        return user


class MessageSerializer(serializers.ModelSerializer):
    """
    Сериализатор для сообщений чата.
    """
    class Meta:
        model = Message
        fields = ('id', 'content', 'role', 'created_at', 'is_read', 'metadata')
        read_only_fields = ('id', 'created_at')


class ChatSerializer(serializers.ModelSerializer):
    """
    Сериализатор для чатов.
    """
    messages = MessageSerializer(many=True, read_only=True)
    messages_count = serializers.IntegerField(source='messages.count', read_only=True)
    
    class Meta:
        model = Chat
        fields = ('id', 'name', 'model', 'created_at', 'updated_at', 'is_favorite', 
                  'settings', 'metadata', 'messages', 'messages_count')
        read_only_fields = ('id', 'created_at', 'updated_at', 'user')
    
    def create(self, validated_data):
        """
        Создает новый чат и связывает его с текущим пользователем.
        """
        user = self.context['request'].user
        chat = Chat.objects.create(user=user, **validated_data)
        
        # Увеличиваем счетчик чатов у пользователя
        user.increment_chats_counter()
        
        return chat


class ChatListSerializer(serializers.ModelSerializer):
    """
    Сериализатор для списка чатов (без сообщений для оптимизации).
    """
    messages_count = serializers.IntegerField(source='messages.count', read_only=True)
    last_message = serializers.SerializerMethodField()
    
    class Meta:
        model = Chat
        fields = ('id', 'name', 'model', 'created_at', 'updated_at', 
                  'is_favorite', 'messages_count', 'last_message')
    
    def get_last_message(self, obj):
        """
        Получает последнее сообщение чата.
        """
        last_message = obj.messages.order_by('-created_at').first()
        if last_message:
            return MessageSerializer(last_message).data
        return None


class ChatSharingSerializer(serializers.ModelSerializer):
    """
    Сериализатор для совместного доступа к чату.
    """
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)
    
    class Meta:
        model = ChatSharing
        fields = ('id', 'chat', 'user', 'username', 'email', 'permission', 'created_at')
        read_only_fields = ('id', 'created_at')
        
    def validate(self, attrs):
        """
        Проверяет, что пользователь не пытается дать доступ самому себе.
        """
        requesting_user = self.context['request'].user
        target_user = attrs.get('user')
        chat = attrs.get('chat')
        
        if target_user == requesting_user:
            raise ValidationError({
                "user": "Вы не можете делиться чатом с самим собой."
            })
        
        if chat.user != requesting_user:
            raise ValidationError({
                "chat": "Вы можете делиться только своими чатами."
            })
            
        return attrs
