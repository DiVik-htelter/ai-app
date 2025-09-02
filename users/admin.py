"""
Конфигурация административного интерфейса для пользователей.
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _

from .models import User, UserProfile


class UserProfileInline(admin.StackedInline):
    """
    Встраиваемая форма для профиля пользователя.
    """
    model = UserProfile
    can_delete = False
    verbose_name_plural = 'профиль'


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """
    Настройка административного интерфейса для пользовательской модели.
    """
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        (_('Personal info'), {'fields': ('first_name', 'last_name', 'email', 'bio')}),
        (
            _('Permissions'),
            {
                'fields': (
                    'is_active',
                    'is_staff',
                    'is_superuser',
                    'is_api_user',
                    'groups',
                    'user_permissions',
                ),
            },
        ),
        (_('Usage statistics'), {'fields': ('chats_count', 'messages_count')}),
        (_('Important dates'), {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (
            None,
            {
                'classes': ('wide',),
                'fields': ('email', 'username', 'password1', 'password2'),
            },
        ),
    )
    list_display = ('email', 'username', 'first_name', 'last_name', 'is_staff', 'chats_count')
    search_fields = ('email', 'username', 'first_name', 'last_name')
    ordering = ('email',)
    inlines = (UserProfileInline,)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    """
    Административный интерфейс для профиля пользователя.
    """
    list_display = ('user', 'phone_number', 'interface_theme')
    search_fields = ('user__email', 'user__username', 'phone_number')
    list_filter = ('interface_theme', 'is_searchable', 'show_online_status')
