/**
 * @fileoverview Интеграционный тест для компонента ChatInterface.
 * 
 * Этот файл содержит интеграционные тесты для основного компонента интерфейса чата.
 * Интеграционные тесты проверяют взаимодействие между несколькими компонентами
 * и их совместную работу в рамках определенного сценария использования.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import ChatInterface from '../../components/ChatInterface/ChatInterface';
import * as ChatContext from '../../context/ChatContext';

// Мокируем модули
vi.mock('react-router-dom', () => ({
  ...vi.importActual('react-router-dom'),
  useParams: vi.fn(),
  useNavigate: vi.fn()
}));

// Мокируем контекст чата
vi.mock('../../context/ChatContext', () => ({
  useChat: vi.fn()
}));

describe('ChatInterface интеграционный тест', () => {
  // Тестовые данные
  const mockChats = [
    {
      id: '123',
      title: 'Тестовый чат',
      messages: [
        {
          id: '1',
          text: 'Привет!',
          sender: 'user',
          timestamp: '2023-01-01T12:00:00.000Z'
        },
        {
          id: '2',
          text: 'Привет! Чем я могу помочь?',
          sender: 'ai',
          timestamp: '2023-01-01T12:00:05.000Z'
        }
      ]
    }
  ];
  
  // Мок-функции
  const mockUpdateChat = vi.fn();
  const mockCreateChat = vi.fn().mockResolvedValue('new-chat-id');
  const mockSendMessageToOllama = vi.fn();
  const mockNavigate = vi.fn();
  
  // Сброс моков перед каждым тестом
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Настройка мока для useNavigate
    const reactRouterDom = require('react-router-dom');
    reactRouterDom.useNavigate.mockReturnValue(mockNavigate);
  });

  it('отображает существующий чат и позволяет отправлять сообщения', async () => {
    // Настройка моков для этого теста
    const reactRouterDom = require('react-router-dom');
    reactRouterDom.useParams.mockReturnValue({ chatId: '123' });
    
    // Настройка мока для useChat
    ChatContext.useChat.mockReturnValue({
      chats: mockChats,
      updateChat: mockUpdateChat,
      createChat: mockCreateChat,
      sendMessageToOllama: mockSendMessageToOllama,
      selectedModel: 'llama2',
      setSelectedModel: vi.fn()
    });
    
    // Рендерим компонент
    render(
      <BrowserRouter>
        <ChatInterface />
      </BrowserRouter>
    );

    // Проверяем, что заголовок чата отображается
    expect(screen.getByText('Тестовый чат')).toBeInTheDocument();
    
    // Проверяем, что сообщение отображается
    expect(screen.getByText('Привет!')).toBeInTheDocument();
    
    // Находим элементы для взаимодействия
    const input = screen.getByTestId('message-input');
    const sendButton = screen.getByTestId('send-button');
    
    // Вводим текст и отправляем сообщение
    fireEvent.change(input, { target: { value: 'Новое сообщение' } });
    fireEvent.click(sendButton);
    
    // Проверяем, что функция sendMessageToOllama была вызвана
    expect(mockSendMessageToOllama).toHaveBeenCalledWith('123', 'Новое сообщение');
  });

  it('отображает экран приветствия, если нет активного чата', () => {
    // Настройка моков для этого теста
    const reactRouterDom = require('react-router-dom');
    reactRouterDom.useParams.mockReturnValue({ chatId: undefined });
    
    // Настройка мока для useChat
    ChatContext.useChat.mockReturnValue({
      chats: mockChats,
      updateChat: mockUpdateChat,
      createChat: mockCreateChat,
      sendMessageToOllama: mockSendMessageToOllama,
      selectedModel: 'llama2',
      setSelectedModel: vi.fn()
    });
    
    // Рендерим компонент
    render(
      <BrowserRouter>
        <ChatInterface />
      </BrowserRouter>
    );
    
    // Проверяем, что отображается приветственный экран
    expect(screen.getByText('Добро пожаловать в ИИ Чат')).toBeInTheDocument();
  });
});
