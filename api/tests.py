"""
Тесты для API AI Chat приложения.
"""
import json
from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework import status

from chats.models import Chat, Message

User = get_user_model()


class AuthenticationTests(APITestCase):
    """
    Тесты для API аутентификации.
    """
    def setUp(self):
        """
        Создаем тестовых пользователей.
        """
        self.test_user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpassword123'
        )
    
    def test_registration(self):
        """
        Проверяет регистрацию нового пользователя.
        """
        url = reverse('register')
        data = {
            'username': 'newuser',
            'email': 'newuser@example.com',
            'password': 'newuserpassword123',
            'password2': 'newuserpassword123',
            'first_name': 'New',
            'last_name': 'User'
        }
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(User.objects.count(), 2)
        self.assertEqual(User.objects.get(username='newuser').email, 'newuser@example.com')
    
    def test_registration_password_mismatch(self):
        """
        Проверяет, что регистрация с несовпадающими паролями приводит к ошибке.
        """
        url = reverse('register')
        data = {
            'username': 'newuser',
            'email': 'newuser@example.com',
            'password': 'newuserpassword123',
            'password2': 'differentpassword',
            'first_name': 'New',
            'last_name': 'User'
        }
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 1)
    
    def test_token_obtain(self):
        """
        Проверяет получение JWT-токенов.
        """
        url = reverse('token_obtain_pair')
        data = {
            'email': 'test@example.com',
            'password': 'testpassword123'
        }
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
    
    def test_token_refresh(self):
        """
        Проверяет обновление JWT-токена.
        """
        # Сначала получаем токены
        url = reverse('token_obtain_pair')
        data = {
            'email': 'test@example.com',
            'password': 'testpassword123'
        }
        response = self.client.post(url, data, format='json')
        refresh_token = response.data['refresh']
        
        # Затем пытаемся обновить токен
        url = reverse('token_refresh')
        data = {'refresh': refresh_token}
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)


class ChatApiTests(APITestCase):
    """
    Тесты для API чатов.
    """
    def setUp(self):
        """
        Создаем тестовых пользователей и чаты.
        """
        # Создаем пользователей
        self.user1 = User.objects.create_user(
            username='user1',
            email='user1@example.com',
            password='userpassword123'
        )
        self.user2 = User.objects.create_user(
            username='user2',
            email='user2@example.com',
            password='userpassword123'
        )
        
        # Создаем чаты для первого пользователя
        self.chat1 = Chat.objects.create(
            user=self.user1,
            name='Test Chat 1',
            model='gpt-3.5'
        )
        self.chat2 = Chat.objects.create(
            user=self.user1,
            name='Test Chat 2',
            model='gpt-4'
        )
        
        # Создаем чат для второго пользователя
        self.chat3 = Chat.objects.create(
            user=self.user2,
            name='Test Chat 3',
            model='gpt-3.5'
        )
        
        # Добавляем сообщения в чаты
        Message.objects.create(
            chat=self.chat1,
            content='Test message 1',
            role='user'
        )
        Message.objects.create(
            chat=self.chat1,
            content='Response to test message 1',
            role='assistant'
        )
    
    def authenticate_user1(self):
        """
        Авторизует первого пользователя и возвращает токен доступа.
        """
        url = reverse('token_obtain_pair')
        data = {
            'email': 'user1@example.com',
            'password': 'userpassword123'
        }
        response = self.client.post(url, data, format='json')
        return response.data['access']
    
    def test_list_chats(self):
        """
        Проверяет получение списка чатов пользователя.
        """
        # Аутентификация
        token = self.authenticate_user1()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        
        # Запрос списка чатов
        url = reverse('chat-list')
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)  # У user1 должно быть 2 чата
    
    def test_create_chat(self):
        """
        Проверяет создание нового чата.
        """
        # Аутентификация
        token = self.authenticate_user1()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        
        # Создание нового чата
        url = reverse('chat-list')
        data = {
            'name': 'New Test Chat',
            'model': 'gpt-4'
        }
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Chat.objects.filter(user=self.user1).count(), 3)
    
    def test_add_message_to_chat(self):
        """
        Проверяет добавление нового сообщения в чат.
        """
        # Аутентификация
        token = self.authenticate_user1()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        
        # Добавление сообщения
        url = reverse('chat-add-message', args=[self.chat1.id])
        data = {
            'content': 'New test message',
            'role': 'user'
        }
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Message.objects.filter(chat=self.chat1).count(), 3)
    
    def test_unauthorized_access(self):
        """
        Проверяет, что неавторизованный пользователь не может получить доступ к API.
        """
        url = reverse('chat-list')
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
    
    def test_cross_user_access(self):
        """
        Проверяет, что пользователь не может получить доступ к чатам другого пользователя.
        """
        # Аутентификация как user1
        token = self.authenticate_user1()
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        
        # Попытка доступа к чату user2
        url = reverse('chat-detail', args=[self.chat3.id])
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
