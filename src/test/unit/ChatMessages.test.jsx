import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ChatMessages from '../../components/ChatMessages/ChatMessages';

// Мокаем scrollIntoView, так как он не реализован в jsdom
window.HTMLElement.prototype.scrollIntoView = vi.fn();

describe('ChatMessages компонент', () => {
  it('отображает пустое состояние, когда нет сообщений', () => {
    render(<ChatMessages messages={[]} />);
    
    expect(screen.getByText('Начните новый разговор с ИИ')).toBeInTheDocument();
  });

  it('отображает список сообщений', () => {
    const messages = [
      {
        id: '1',
        text: 'Привет, как дела?',
        sender: 'user',
        timestamp: new Date().toISOString()
      },
      {
        id: '2',
        text: 'У меня всё хорошо, спасибо!',
        sender: 'ai',
        timestamp: new Date().toISOString()
      }
    ];
    
    render(<ChatMessages messages={messages} />);
    
    expect(screen.getByText('Привет, как дела?')).toBeInTheDocument();
    expect(screen.getByText('У меня всё хорошо, спасибо!')).toBeInTheDocument();
  });

  it('вызывает scrollIntoView при обновлении сообщений', () => {
    const messages = [
      {
        id: '1',
        text: 'Тестовое сообщение',
        sender: 'user',
        timestamp: new Date().toISOString()
      }
    ];
    
    render(<ChatMessages messages={messages} />);
    
    // Проверяем, что scrollIntoView был вызван
    expect(window.HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
