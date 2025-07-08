import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ChatMessage from '../../components/ChatMessage/ChatMessage';

describe('ChatMessage компонент', () => {
  it('отображает сообщение пользователя корректно', () => {
    const userMessage = {
      id: '1',
      text: 'Привет, это тестовое сообщение',
      sender: 'user',
      timestamp: new Date().toISOString()
    };
    
    render(<ChatMessage message={userMessage} />);
    
    const messageElement = screen.getByTestId('chat-message');
    expect(messageElement).toHaveClass('user');
    expect(messageElement).toHaveTextContent('Вы');
    expect(messageElement).toHaveTextContent('Привет, это тестовое сообщение');
  });

  it('отображает сообщение ИИ корректно', () => {
    const aiMessage = {
      id: '2',
      text: 'Привет, я ИИ ассистент',
      sender: 'ai',
      timestamp: new Date().toISOString()
    };
    
    render(<ChatMessage message={aiMessage} />);
    
    const messageElement = screen.getByTestId('chat-message');
    expect(messageElement).toHaveClass('ai');
    expect(messageElement).toHaveTextContent('ИИ');
    expect(messageElement).toHaveTextContent('Привет, я ИИ ассистент');
  });

  it('отображает временную метку сообщения', () => {
    const message = {
      id: '3',
      text: 'Тестовое сообщение с временной меткой',
      sender: 'user',
      timestamp: new Date('2023-01-01T12:00:00').toISOString()
    };
    
    render(<ChatMessage message={message} />);
    
    // Проверяем, что временная метка отображается в правильном формате
    // Формат зависит от локали, поэтому проверяем только наличие
    const messageElement = screen.getByTestId('chat-message');
    expect(messageElement.textContent).toContain('12:00');
  });
});
