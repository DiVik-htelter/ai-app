"""
Модели для управления чатами и сообщениями.
"""
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _


class Chat(models.Model):
    """
    Модель чата между пользователем и ИИ.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='chats',
        verbose_name=_('user')
    )
    name = models.CharField(_('chat name'), max_length=255)
    model = models.CharField(_('AI model'), max_length=100, default='default')
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)
    is_favorite = models.BooleanField(_('favorite'), default=False)
    
    # Метаданные и настройки чата
    settings = models.JSONField(_('chat settings'), default=dict, blank=True)
    metadata = models.JSONField(_('metadata'), default=dict, blank=True)
    
    class Meta:
        verbose_name = _('chat')
        verbose_name_plural = _('chats')
        ordering = ['-updated_at']
    
    def __str__(self):
        return f"{self.name} ({self.user.username})"
    
    def add_message(self, content, role='user', metadata=None):
        """
        Добавляет новое сообщение в чат.
        
        Args:
            content: Содержимое сообщения
            role: Роль отправителя (user, assistant, system)
            metadata: Дополнительные данные о сообщении
        
        Returns:
            Message: Созданное сообщение
        """
        if metadata is None:
            metadata = {}
            
        message = Message.objects.create(
            chat=self,
            content=content,
            role=role,
            metadata=metadata
        )
        
        # Обновляем счетчик сообщений пользователя
        self.user.increment_messages_counter()
        
        # Обновляем время последнего сообщения
        self.save(update_fields=['updated_at'])
        
        return message


class Message(models.Model):
    """
    Модель сообщения в чате.
    """
    ROLE_CHOICES = (
        ('user', _('User')),
        ('assistant', _('Assistant')),
        ('system', _('System')),
        ('error', _('Error')),
    )
    
    chat = models.ForeignKey(
        Chat,
        on_delete=models.CASCADE,
        related_name='messages',
        verbose_name=_('chat')
    )
    content = models.TextField(_('content'))
    role = models.CharField(
        _('role'),
        max_length=20,
        choices=ROLE_CHOICES,
        default='user'
    )
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    is_read = models.BooleanField(_('is read'), default=False)
    
    # Дополнительные данные о сообщении (время генерации, токены и т.д.)
    metadata = models.JSONField(_('metadata'), default=dict, blank=True)
    
    class Meta:
        verbose_name = _('message')
        verbose_name_plural = _('messages')
        ordering = ['created_at']
    
    def __str__(self):
        return f"{self.role}: {self.content[:50]}..."


class ChatSharing(models.Model):
    """
    Модель для управления доступом к чатам между пользователями.
    """
    PERMISSION_CHOICES = (
        ('read', _('Read only')),
        ('write', _('Read and write')),
        ('admin', _('Admin')),
    )
    
    chat = models.ForeignKey(
        Chat,
        on_delete=models.CASCADE,
        related_name='shared_with',
        verbose_name=_('chat')
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='shared_chats',
        verbose_name=_('user')
    )
    permission = models.CharField(
        _('permission'),
        max_length=20,
        choices=PERMISSION_CHOICES,
        default='read'
    )
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    
    class Meta:
        verbose_name = _('chat sharing')
        verbose_name_plural = _('chat sharings')
        unique_together = ('chat', 'user')
    
    def __str__(self):
        return f"{self.chat.name} shared with {self.user.username} ({self.permission})"
