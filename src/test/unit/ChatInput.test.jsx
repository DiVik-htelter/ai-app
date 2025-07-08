/**
 * @fileoverview Модульные тесты для компонента ChatInput.
 * 
 * Этот файл содержит набор тестов, проверяющих корректность работы компонента
 * ввода сообщений (ChatInput). Тесты проверяют отображение компонента, активацию
 * кнопки отправки, вызов функции отправки сообщения и состояние загрузки.
 */

// Импорт React для работы с JSX
import React from 'react';
// Импорт утилит для тестирования из библиотеки Testing Library
import { render, screen, fireEvent } from '@testing-library/react';
// Импорт функций для написания тестов из библиотеки Vitest
import { describe, it, expect, vi } from 'vitest';
// Импорт тестируемого компонента
import ChatInput from '../../components/ChatInput/ChatInput';

/**
 * Набор тестов для компонента ChatInput.
 * 
 * Функция describe группирует связанные тесты в один блок.
 * Первый параметр - название группы тестов.
 * Второй параметр - функция, содержащая тесты.
 */
describe('ChatInput компонент', () => {
  /**
   * Тест проверяет корректное отображение компонента ChatInput.
   * 
   * Проверяется наличие поля ввода и кнопки отправки в документе,
   * а также что кнопка отправки изначально отключена (disabled).
   */
  it('отображается корректно', () => {
    // Рендерим компонент с минимальными необходимыми пропсами
    render(<ChatInput onSendMessage={() => {}} isLoading={false} />);
    
    // Проверяем, что поле ввода присутствует в документе
    expect(screen.getByTestId('message-input')).toBeInTheDocument();
    // Проверяем, что кнопка отправки присутствует в документе
    expect(screen.getByTestId('send-button')).toBeInTheDocument();
    // Проверяем, что кнопка отправки изначально отключена (так как поле ввода пустое)
    expect(screen.getByTestId('send-button')).toBeDisabled();
  });

  /**
   * Тест проверяет активацию кнопки отправки при вводе текста.
   * 
   * Проверяется, что кнопка отправки становится активной (не disabled),
   * когда пользователь вводит текст в поле ввода.
   */
  it('активирует кнопку отправки при вводе текста', () => {
    // Рендерим компонент
    render(<ChatInput onSendMessage={() => {}} isLoading={false} />);
    
    // Получаем ссылку на поле ввода
    const input = screen.getByTestId('message-input');
    // Симулируем событие изменения значения поля ввода
    fireEvent.change(input, { target: { value: 'Тестовое сообщение' } });
    
    // Проверяем, что кнопка отправки теперь активна
    expect(screen.getByTestId('send-button')).not.toBeDisabled();
  });

  /**
   * Тест проверяет вызов функции onSendMessage при отправке формы.
   * 
   * Проверяется, что при вводе текста и нажатии на кнопку отправки:
   * 1. Вызывается функция onSendMessage с введенным текстом
   * 2. Поле ввода очищается после отправки
   */
  it('вызывает функцию onSendMessage при отправке формы', () => {
    // Создаем мок-функцию для проверки вызова
    const mockSendMessage = vi.fn();
    // Рендерим компонент с мок-функцией
    render(<ChatInput onSendMessage={mockSendMessage} isLoading={false} />);
    
    // Получаем ссылки на элементы
    const input = screen.getByTestId('message-input');
    const button = screen.getByTestId('send-button');
    
    // Симулируем ввод текста
    fireEvent.change(input, { target: { value: 'Тестовое сообщение' } });
    // Симулируем нажатие на кнопку отправки
    fireEvent.click(button);
    
    // Проверяем, что функция onSendMessage была вызвана с правильным аргументом
    expect(mockSendMessage).toHaveBeenCalledWith('Тестовое сообщение');
    // Проверяем, что поле ввода было очищено после отправки
    expect(input.value).toBe('');
  });

  /**
   * Тест проверяет состояние компонента при загрузке (isLoading=true).
   * 
   * Проверяется, что при активном состоянии загрузки:
   * 1. Поле ввода отключено (disabled)
   * 2. Кнопка отправки отключена (disabled)
   * 3. Текст на кнопке меняется на 'Отправка...'
   */
  it('отключает ввод и кнопку при загрузке', () => {
    // Рендерим компонент с активным состоянием загрузки
    render(<ChatInput onSendMessage={() => {}} isLoading={true} />);
    
    // Проверяем, что поле ввода отключено
    expect(screen.getByTestId('message-input')).toBeDisabled();
    // Проверяем, что кнопка отправки отключена
    expect(screen.getByTestId('send-button')).toBeDisabled();
    // Проверяем, что текст на кнопке изменился
    expect(screen.getByTestId('send-button')).toHaveTextContent('Отправка...');
  });
});
