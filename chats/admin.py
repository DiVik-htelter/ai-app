"""
Конфигурация административного интерфейса для чатов и сообщений.
"""
from django.contrib import admin
from django.utils.translation import gettext_lazy as _

from .models import Chat, Message, ChatSharing


class MessageInline(admin.TabularInline):
    """
    Встроенное отображение сообщений в чате.
    """
    model = Message
    extra = 0
    fields = ('role', 'content', 'created_at', 'is_read')
    readonly_fields = ('created_at',)
    ordering = ('created_at',)
    max_num = 20
    can_delete = True


class ChatSharingInline(admin.TabularInline):
    """
    Встроенное отображение доступов к чату.
    """
    model = ChatSharing
    extra = 1
    fields = ('user', 'permission', 'created_at')
    readonly_fields = ('created_at',)


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    """
    Административный интерфейс для управления чатами.
    """
    list_display = ('name', 'user', 'model', 'created_at', 'updated_at', 'message_count')
    list_filter = ('model', 'is_favorite', 'created_at')
    search_fields = ('name', 'user__username', 'user__email')
    readonly_fields = ('created_at', 'updated_at')
    date_hierarchy = 'created_at'
    inlines = (MessageInline, ChatSharingInline)
    
    def message_count(self, obj):
        """
        Возвращает количество сообщений в чате.
        """
        return obj.messages.count()
    
    message_count.short_description = _('Messages')


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    """
    Административный интерфейс для управления сообщениями.
    """
    list_display = ('short_content', 'chat', 'role', 'created_at', 'is_read')
    list_filter = ('role', 'is_read', 'created_at')
    search_fields = ('content', 'chat__name', 'chat__user__username')
    readonly_fields = ('created_at',)
    date_hierarchy = 'created_at'
    
    def short_content(self, obj):
        """
        Сокращенное содержание сообщения.
        """
        max_length = 50
        content = obj.content
        if len(content) > max_length:
            return f"{content[:max_length]}..."
        return content
    
    short_content.short_description = _('Content')


@admin.register(ChatSharing)
class ChatSharingAdmin(admin.ModelAdmin):
    """
    Административный интерфейс для управления общими чатами.
    """
    list_display = ('chat', 'user', 'permission', 'created_at')
    list_filter = ('permission', 'created_at')
    search_fields = ('chat__name', 'user__username', 'user__email')
    readonly_fields = ('created_at',)
