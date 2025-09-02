"""
Модели пользователей для AI Chat приложения.
"""
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils.translation import gettext_lazy as _


class User(AbstractUser):
    """
    Расширенная модель пользователя с дополнительными полями.
    """
    email = models.EmailField(
        _('email address'),
        unique=True,
        error_messages={
            'unique': _("Пользователь с таким email уже существует."),
        },
    )
    
    # Биография или информация о пользователе
    bio = models.TextField(_('biography'), blank=True)
    
    # Настройки пользователя хранятся в JSON
    settings = models.JSONField(_('user settings'), default=dict, blank=True)
    
    # Дата последнего входа
    last_login_ip = models.GenericIPAddressField(_('last login IP'), null=True, blank=True)
    
    # Статистика использования
    chats_count = models.PositiveIntegerField(_('chats count'), default=0)
    messages_count = models.PositiveIntegerField(_('messages count'), default=0)
    
    # Флаг для API-ключей
    is_api_user = models.BooleanField(_('API user'), default=False)
    
    # Настройка авторизации через почту вместо имени пользователя
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
    
    class Meta:
        verbose_name = _('user')
        verbose_name_plural = _('users')
        swappable = 'AUTH_USER_MODEL'
    
    def __str__(self):
        return self.email
    
    def get_full_name(self):
        """
        Возвращает полное имя пользователя.
        """
        full_name = f"{self.first_name} {self.last_name}".strip()
        return full_name or self.username
    
    def increment_chats_counter(self):
        """
        Увеличивает счетчик чатов пользователя.
        """
        self.chats_count += 1
        self.save(update_fields=['chats_count'])
    
    def increment_messages_counter(self, count=1):
        """
        Увеличивает счетчик сообщений пользователя.
        """
        self.messages_count += count
        self.save(update_fields=['messages_count'])


class UserProfile(models.Model):
    """
    Расширенный профиль пользователя с дополнительной информацией.
    """
    user = models.OneToOneField(
        User, 
        on_delete=models.CASCADE, 
        related_name='profile',
        verbose_name=_('user')
    )
    avatar = models.ImageField(
        _('avatar'),
        upload_to='avatars/',
        null=True,
        blank=True
    )
    phone_number = models.CharField(_('phone number'), max_length=20, blank=True)
    telegram = models.CharField(_('telegram'), max_length=100, blank=True)
    
    # Настройки приватности
    is_searchable = models.BooleanField(_('searchable profile'), default=True)
    show_online_status = models.BooleanField(_('show online status'), default=True)
    
    # Дополнительные настройки
    interface_theme = models.CharField(
        _('interface theme'),
        max_length=20,
        choices=[('light', 'Светлая'), ('dark', 'Темная'), ('system', 'Системная')],
        default='system'
    )
    
    class Meta:
        verbose_name = _('user profile')
        verbose_name_plural = _('user profiles')
    
    def __str__(self):
        return f"Профиль {self.user.username}"
