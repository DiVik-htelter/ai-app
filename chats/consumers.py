"""
WebSocket consumers для обработки real-time соединений чата.
"""
import json
import logging
from datetime import datetime

from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async

from config.monitoring import measure_execution_time, track_user_event
from .models import Chat, Message


logger = logging.getLogger('ai_chat.consumers')


class ChatConsumer(AsyncWebsocketConsumer):
    """
    Consumer для обработки WebSocket соединений в чатах.
    Обеспечивает real-time обмен сообщениями и статусы печати.
    """
    
    async def connect(self):
        """
        Обработка подключения пользователя к WebSocket.
        """
        self.user = self.scope["user"]
        self.chat_id = self.scope['url_route']['kwargs']['chat_id']
        self.room_group_name = f'chat_{self.chat_id}'
        
        # Проверка доступа к чату
        if not await self.has_chat_access():
            logger.warning(f"Отказано в доступе к чату {self.chat_id} для пользователя {self.user.id}")
            await self.close()
            return
            
        # Присоединение к группе чата
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
        
        # Отправка истории сообщений при подключении
        history = await self.get_chat_history()
        await self.send(text_data=json.dumps({
            'type': 'chat_history',
            'messages': history
        }))
        
        # Отслеживание события подключения
        if self.user.is_authenticated:
            track_user_event(self.user.id, 'chat_connect', {'chat_id': self.chat_id})
    
    async def disconnect(self, close_code):
        """
        Обработка отключения пользователя.
        """
        # Отключение от группы
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
        
        if hasattr(self, 'user') and self.user.is_authenticated:
            track_user_event(self.user.id, 'chat_disconnect', {
                'chat_id': self.chat_id, 
                'reason': close_code
            })
    
    @measure_execution_time(name="websocket_receive")
    async def receive(self, text_data):
        """
        Обработка входящих сообщений от клиента.
        """
        try:
            text_data_json = json.loads(text_data)
            message_type = text_data_json.get('type', 'message')
            
            if message_type == 'message':
                content = text_data_json['content']
                
                # Сохранение сообщения пользователя в БД
                message = await self.save_message(content, 'user')
                
                # Отправка сообщения всем участникам чата
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'chat_message',
                        'message': message
                    }
                )
                
                # Здесь можно добавить вызов AI модели для генерации ответа
                # и отправки его обратно в чат
                
            elif message_type == 'typing':
                # Отправка статуса печати другим участникам
                is_typing = text_data_json.get('is_typing', False)
                
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'user_typing',
                        'user_id': str(self.user.id),
                        'username': self.user.username,
                        'is_typing': is_typing
                    }
                )
                
        except Exception as e:
            logger.error(f"Ошибка при обработке WebSocket сообщения: {e}")
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Произошла ошибка при обработке сообщения'
            }))
    
    async def chat_message(self, event):
        """
        Отправка сообщения чата клиенту.
        """
        message = event['message']
        
        # Отправка сообщения WebSocket
        await self.send(text_data=json.dumps({
            'type': 'chat_message',
            'message': message
        }))
    
    async def user_typing(self, event):
        """
        Отправка статуса печати клиенту.
        """
        # Отправка статуса WebSocket
        await self.send(text_data=json.dumps({
            'type': 'user_typing',
            'user_id': event['user_id'],
            'username': event['username'],
            'is_typing': event['is_typing']
        }))
    
    @database_sync_to_async
    def has_chat_access(self):
        """
        Проверяет, имеет ли пользователь доступ к чату.
        """
        if not self.user.is_authenticated:
            return False
            
        try:
            chat = Chat.objects.get(id=self.chat_id)
            return chat.user_id == self.user.id
        except Chat.DoesNotExist:
            return False
    
    @database_sync_to_async
    def get_chat_history(self):
        """
        Получает историю сообщений чата.
        """
        try:
            # Получаем последние 50 сообщений
            messages = Message.objects.filter(
                chat_id=self.chat_id
            ).order_by('-created_at')[:50]
            
            # Конвертируем в формат для отправки
            return [{
                'id': str(msg.id),
                'content': msg.content,
                'role': msg.role,
                'created_at': msg.created_at.isoformat(),
                'metadata': msg.metadata
            } for msg in reversed(list(messages))]
            
        except Exception as e:
            logger.error(f"Ошибка при получении истории чата {self.chat_id}: {e}")
            return []
    
    @database_sync_to_async
    def save_message(self, content, role='user'):
        """
        Сохраняет сообщение в базу данных.
        
        Args:
            content: Содержимое сообщения
            role: Роль отправителя (user, assistant, system)
            
        Returns:
            dict: Данные о сообщении
        """
        try:
            chat = Chat.objects.get(id=self.chat_id)
            
            # Создаем сообщение через метод модели
            message = chat.add_message(
                content=content,
                role=role,
                metadata={
                    'ip': self.scope.get('client', ['0.0.0.0'])[0],
                    'timestamp': datetime.now().timestamp()
                }
            )
            
            # Формируем ответ
            return {
                'id': str(message.id),
                'content': message.content,
                'role': message.role,
                'created_at': message.created_at.isoformat(),
                'metadata': message.metadata
            }
            
        except Exception as e:
            logger.error(f"Ошибка при сохранении сообщения: {e}")
            raise
