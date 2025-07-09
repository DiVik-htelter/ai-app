/**
 * @fileoverview Модуль контекста для управления состоянием чатов в приложении.
 * 
 * Этот модуль предоставляет глобальное состояние для хранения и управления чатами,
 * включая их создание, обновление и удаление. Также обеспечивает персистентность
 * данных через localStorage и интеграцию с локальным Ollama API.
 */

import React, { createContext, useState, useContext, useEffect } from 'react';

// Импортируем сервисы
import ollamaService from '../services/ollamaService';
import chatService from '../services/chatService';
import { storageConfig } from '../services/configService';

/**
 * Контекст для хранения и управления состоянием чатов.
 * 
 * @type {React.Context}
 */
const ChatContext = createContext();

/**
 * Пользовательский хук для доступа к контексту чатов.
 * 
 * Позволяет компонентам получать доступ к состоянию чатов и методам для их управления
 * без необходимости использовать Consumer или Context.Consumer.
 * 
 * @returns {Object} Объект с состоянием чатов и методами для их управления
 * @example
 * // В компоненте:
 * const { chats, createChat, updateChat, deleteChat } = useChat();
 */
export const useChat = () => useContext(ChatContext);

/**
 * Провайдер контекста чатов.
 * 
 * Компонент, который предоставляет доступ к состоянию чатов всем дочерним компонентам.
 * Реализует загрузку чатов из localStorage при инициализации и сохранение при изменении.
 * Также обеспечивает интеграцию с локальным Ollama API для генерации ответов ИИ.
 * 
 * @param {Object} props - Свойства компонента
 * @param {React.ReactNode} props.children - Дочерние компоненты
 * @returns {React.ReactElement} Провайдер контекста с дочерними компонентами
 */
export const ChatProvider = ({ children }) => {
  /**
   * Состояние для хранения всех чатов.
   * 
   * @type {[Array, Function]} Массив чатов и функция для его обновления
   */
  const [chats, setChats] = useState([]);
  
  /**
   * Состояние для хранения выбранной модели ИИ.
   * 
   * @type {[string, Function]} Название модели и функция для его обновления
   */
  const [selectedModel, setSelectedModel] = useState('llama2');
  
  /**
   * Эффект для загрузки чатов из localStorage при инициализации компонента.
   * Выполняется только один раз при монтировании компонента.
   */
  useEffect(() => {
    try {
      // Используем сервис для загрузки чатов
      const loadedChats = chatService.loadChats();
      setChats(loadedChats);
      
      // Также проверяем доступность Ollama API
      const checkApi = async () => {
        const isAvailable = await ollamaService.checkApiAvailability();
        if (!isAvailable) {
          console.warn('Внимание: Ollama API недоступен. Приложение будет работать без генерации ответов ИИ.');
        }
      };
      
      checkApi();
    } catch (error) {
      console.error('Ошибка при загрузке чатов:', error);
    }
  }, []);
  
  /**
   * Эффект для сохранения чатов в localStorage при изменении состояния.
   * Выполняется каждый раз при изменении массива чатов.
   */
  useEffect(() => {
    try {
      // Используем сервис для сохранения чатов
      if (chats.length > 0) {
        chatService.saveChats(chats);
      }
    } catch (error) {
      console.error('Ошибка при сохранении чатов:', error);
    }
  }, [chats]);
  
  /**
   * Создает новый чат и добавляет его в начало списка чатов.
   * 
   * @param {string} name - Название чата (опционально)
   * @returns {string} Идентификатор созданного чата
   */
  const createChat = (name = 'Новый чат') => {
    try {
      // Используем сервис для создания чата
      const newChat = chatService.createChat(name);
      
      // Добавляем новый чат в начало массива
      setChats(prevChats => [newChat, ...prevChats]);
      return newChat.id;
    } catch (error) {
      console.error('Ошибка при создании чата:', error);
      return null;
    }
  };
  
  /**
   * Обновляет существующий чат по его идентификатору.
   * 
   * @param {string} chatId - Идентификатор чата для обновления
   * @param {Object} updates - Объект с обновляемыми полями
   */
  const updateChat = (chatId, updates) => {
    try {
      // Находим чат для обновления
      const chat = chats.find(c => c.id === chatId);
      if (!chat) return;
      
      // Используем сервис для обновления
      const updatedChat = chatService.updateChat(chat, updates);
      
      // Обновляем состояние
      setChats(prevChats =>
        prevChats.map(c => c.id === chatId ? updatedChat : c)
      );
    } catch (error) {
      console.error('Ошибка при обновлении чата:', error);
    }
  };
  
  /**
   * Удаляет чат по его идентификатору.
   * 
   * @param {string} chatId - Идентификатор чата для удаления
   */
  const deleteChat = (chatId) => {
    try {
      // Используем сервис для удаления
      const updatedChats = chatService.deleteChat(chats, chatId);
      setChats(updatedChats);
    } catch (error) {
      console.error('Ошибка при удалении чата:', error);
    }
  };
  
  /**
   * Отправляет сообщение пользователя и получает ответ от ИИ через Ollama API.
   * 
   * @param {string} chatId - Идентификатор чата
   * @param {string} message - Текст сообщения пользователя
   * @returns {Promise<Object>} Объект сообщения от ИИ или об ошибке
   */
  const sendMessageToOllama = async (chatId, message) => {
    try {
      // Проверяем доступность чата
      const chat = chats.find(c => c.id === chatId);
      if (!chat) {
        throw new Error('Чат не найден');
      }
      
      // Валидируем сообщение
      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        throw new Error('Сообщение не может быть пустым');
      }
      
      // Добавляем сообщение пользователя
      let updatedChat = chatService.addMessage(chat, message, 'user');
      
      // Обновляем заголовок чата, если он не установлен
      if (!updatedChat.name) {
        updatedChat = chatService.updateChat(updatedChat, {
          name: message.substring(0, 20) + (message.length > 20 ? '...' : '')
        });
      }
      
      // Обновляем состояние чата
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? updatedChat : c)
      );
      
      // Проверяем доступность API
      const isApiAvailable = await ollamaService.checkApiAvailability();
      if (!isApiAvailable) {
        throw new Error('Сервер Ollama недоступен. Проверьте, что он запущен и правильно настроен.');
      }
      
      // Используем chatService для отправки сообщения и получения ответа
      updatedChat = await chatService.sendMessageAndGetResponse(updatedChat, message, selectedModel);
      
      // Обновляем состояние чата
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? updatedChat : c)
      );
      
      // Возвращаем последнее сообщение (от ИИ)
      return updatedChat.messages[updatedChat.messages.length - 1];
      
    } catch (error) {
      console.error('Ошибка при отправке сообщения:', error);
      
      // Находим чат для добавления сообщения об ошибке
      const chat = chats.find(c => c.id === chatId);
      if (!chat) return null;
      
      // Создаем информативное сообщение об ошибке
      const errorText = error.message && typeof error.message === 'string' ? 
        `Ошибка: ${error.message}` : 
        'Извините, произошла ошибка при получении ответа. Убедитесь, что Ollama запущена и доступна.';
      
      // Добавляем сообщение об ошибке
      const updatedChat = chatService.addMessage(chat, errorText, 'error');
      
      // Обновляем состояние чата
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? updatedChat : c)
      );
      
      // Возвращаем сообщение об ошибке
      return updatedChat.messages[updatedChat.messages.length - 1];
    }
  };
  
  /**
   * Состояние для хранения доступности API
   */
  const [isApiAvailable, setIsApiAvailable] = useState(true);
  
  /**
   * Состояние для хранения индикатора загрузки
   */
  const [isLoading, setIsLoading] = useState(false);
  
  /**
   * Проверяет доступность API и обновляет состояние
   * 
   * @returns {Promise<boolean>} Доступен ли API
   */
  const checkApiAvailability = async () => {
    const available = await ollamaService.checkApiAvailability();
    setIsApiAvailable(available);
    return available;
  };
  
  /**
   * Получает список доступных моделей
   * 
   * @returns {Promise<string[]>} Список доступных моделей
   */
  const getAvailableModels = async () => {
    try {
      setIsLoading(true);
      const models = await ollamaService.getAvailableModels();
      return models;
    } catch (error) {
      console.error('Ошибка при получении списка моделей:', error);
      return [];
    } finally {
      setIsLoading(false);
    }
  };
  
  /**
   * Объект со значениями и методами, предоставляемыми через контекст.
   * 
   * @type {Object}
   * @property {Array} chats - Массив всех чатов
   * @property {Function} createChat - Функция для создания нового чата
   * @property {Function} updateChat - Функция для обновления существующего чата
   * @property {Function} deleteChat - Функция для удаления чата
   * @property {string} selectedModel - Текущая выбранная модель ИИ
   * @property {Function} setSelectedModel - Функция для изменения выбранной модели
   * @property {Function} sendMessageToOllama - Функция для отправки сообщения в Ollama
   * @property {boolean} isApiAvailable - Доступность API
   * @property {Function} checkApiAvailability - Функция для проверки доступности API
   * @property {Function} getAvailableModels - Функция для получения списка моделей
   * @property {boolean} isLoading - Индикатор загрузки
   */
  const value = {
    chats,
    createChat,
    updateChat,
    deleteChat,
    selectedModel,
    setSelectedModel,
    sendMessageToOllama,
    isApiAvailable,
    checkApiAvailability,
    getAvailableModels,
    isLoading
  };
  
  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
