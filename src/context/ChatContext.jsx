/**
 * @fileoverview Модуль контекста для управления состоянием чатов в приложении.
 * 
 * Этот модуль предоставляет глобальное состояние для хранения и управления чатами,
 * включая их создание, обновление и удаление. Обеспечивает взаимодействие с Django API
 * через JWT-авторизацию, а также интеграцию с локальным Ollama API для генерации ответов.
 */

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';

// Импортируем сервисы
import ollamaService from '../services/ollamaService';
import chatService from '../services/chatService';
import chatApiService from '../services/chatApiService';
import { storageConfig } from '../services/configService';
import { logClient, logError, logUserAction } from '../services/logService';
import { useAuth } from '../contexts/AuthContext';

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
   * Получаем состояние авторизации из контекста
   */
  const { isAuthenticated } = useAuth();
  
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
   * Состояние для отслеживания загрузки данных
   */
  const [loading, setLoading] = useState(false);
  
  /**
   * Состояние для хранения ошибок
   */
  const [error, setError] = useState(null);
  
  /**
   * Состояние для хранения доступности API
   */
  const [isApiAvailable, setIsApiAvailable] = useState(true);
  
  /**
   * Загрузка чатов с бэкенда через API
   */
  const loadChatsFromApi = useCallback(async () => {
    if (!isAuthenticated()) {
      setChats([]);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const loadedChats = await chatApiService.loadChats();
      setChats(loadedChats);
      logClient('Чаты успешно загружены с бэкенда', { count: loadedChats.length });
    } catch (err) {
      setError('Ошибка при загрузке чатов: ' + err.message);
      logError('Ошибка при загрузке чатов с бэкенда', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);
  
  /**
   * Эффект для загрузки чатов при авторизации пользователя
   * Выполняется при монтировании компонента и при изменении состояния авторизации
   */
  useEffect(() => {
    if (isAuthenticated()) {
      loadChatsFromApi();
    } else {
      // Если пользователь не авторизован, используем локальное хранилище
      try {
        const loadedChats = chatService.loadChats();
        setChats(loadedChats);
      } catch (error) {
        logError('Ошибка при загрузке чатов из локального хранилища', error);
      }
    }
    
    // Также проверяем доступность Ollama API для локальной генерации
    const checkApi = async () => {
      const isAvailable = await ollamaService.checkApiAvailability();
      setIsApiAvailable(isAvailable);
      if (!isAvailable) {
        logClient('Ollama API недоступен. Приложение будет работать без локальной генерации ответов ИИ.');
      }
    };
    
    checkApi();
  }, [loadChatsFromApi, isAuthenticated]);
  
  /**
   * Эффект для сохранения чатов в localStorage при работе без авторизации
   */
  useEffect(() => {
    if (!isAuthenticated() && chats.length > 0) {
      try {
        chatService.saveChats(chats);
      } catch (error) {
        logError('Ошибка при сохранении чатов в локальное хранилище', error);
      }
    }
  }, [chats, isAuthenticated]);
  
  /**
   * Создает новый чат и добавляет его в начало списка чатов.
   * 
   * @param {string} name - Название чата (опционально)
   * @returns {Promise<string>} Промис с идентификатором созданного чата
   */
  const createChat = async (name = 'Новый чат') => {
    try {
      setLoading(true);
      setError(null);
      
      if (isAuthenticated()) {
        // Используем API сервис для создания нового чата
        logUserAction(`Создание нового чата через API: "${name}"`);
        const newChat = await chatApiService.createChat(name);
        
        // Добавляем чат в начало массива
        setChats(prevChats => [newChat, ...prevChats]);
        
        return newChat.id;
      } else {
        // Используем локальный сервис для создания чата
        logUserAction(`Создание нового локального чата: "${name}"`);
        const newChat = chatService.createChat(name);
        
        // Добавляем чат в начало массива
        setChats(prevChats => [newChat, ...prevChats]);
        
        return newChat.id;
      }
    } catch (error) {
      setError(`Ошибка при создании чата: ${error.message}`);
      logError('Ошибка при создании чата', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  /**
   * Обновляет существующий чат по его идентификатору.
   * 
   * @param {string} chatId - Идентификатор чата для обновления
   * @param {Object} updates - Объект с обновляемыми полями
   * @returns {Promise<void>} Промис без возвращаемого значения
   */
  const updateChat = async (chatId, updates) => {
    try {
      setLoading(true);
      setError(null);
      
      // Проверяем, что чат существует в локальном состоянии
      const chat = chats.find(c => c.id === chatId);
      if (!chat) {
        const error = new Error(`Чат с ID ${chatId} не найден`);
        setError(error.message);
        logError(error.message, error);
        throw error;
      }
      
      logUserAction(`Обновление чата (ID: ${chatId})`, { updates });
      
      let updatedChat;
      if (isAuthenticated()) {
        // Используем API сервис для обновления чата
        updatedChat = await chatApiService.updateChat(chatId, updates);
      } else {
        // Используем локальный сервис
        updatedChat = chatService.updateChat(chat, updates);
      }
      
      // Обновляем состояние чата в массиве
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? updatedChat : c)
      );
      
    } catch (error) {
      setError(`Ошибка при обновлении чата: ${error.message}`);
      logError('Ошибка при обновлении чата', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  /**
   * Удаляет чат по его идентификатору.
   * 
   * @param {string} chatId - Идентификатор чата для удаления
   * @returns {Promise<void>} Промис без возвращаемого значения
   */
  const deleteChat = async (chatId) => {
    try {
      setLoading(true);
      setError(null);
      
      logUserAction(`Запрос на удаление чата (ID: ${chatId})`);
      
      if (isAuthenticated()) {
        // Используем API сервис для удаления чата
        await chatApiService.deleteChat(chatId);
      } else {
        // Используем локальный сервис
        chatService.deleteChat(chatId, chats);
      }
      
      // Обновляем список чатов в локальном состоянии
      setChats(prevChats => prevChats.filter(c => c.id !== chatId));
      
      logClient(`Чат (ID: ${chatId}) успешно удален`);
      
    } catch (error) {
      setError(`Ошибка при удалении чата: ${error.message}`);
      logError('Ошибка при удалении чата', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  /**
   * Отправляет сообщение через Django API с JWT-аутентификацией
   * 
   * @param {string} chatId - Идентификатор чата
   * @param {string} messageText - Текст сообщения
   * @returns {Promise<Object>} Промис с объектом сообщения
   */
  const sendMessageToAPI = async (chatId, messageText) => {
    try {
      setLoading(true);
      setError(null);
      
      // Находим чат для отправки сообщения
      const chat = chats.find(c => c.id === chatId);
      if (!chat) {
        const error = new Error(`Чат с ID ${chatId} не найден`);
        setError(error.message);
        logError('Ошибка при отправке сообщения', error);
        throw error;
      }
      
      // Отправляем сообщение пользователя через API
      logUserAction(`Отправка сообщения в чат (ID: ${chatId})`);
      const userMessage = await chatApiService.sendMessage(chatId, messageText);
      
      // Обновляем локальное состояние чата с новым сообщением
      const updatedChat = await chatApiService.loadChat(chatId);
      
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? updatedChat : c)
      );
      
      // Запрашиваем ответ ИИ через API
      logClient(`Ожидание ответа от ИИ...`);
      const aiResponse = await chatApiService.getAIResponse(chatId, userMessage.id);
      
      // Обновляем чат с новым ответом ИИ
      const finalChat = await chatApiService.loadChat(chatId);
      
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? finalChat : c)
      );
      
      return aiResponse;
    } catch (error) {
      setError(`Ошибка при отправке сообщения: ${error.message}`);
      logError('Ошибка при отправке сообщения через API', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  /**
   * Отправляет сообщение пользователя и получает ответ от ИИ.
   * Выбирает метод отправки в зависимости от авторизации - через API или локально через Ollama.
   * 
   * @param {string} chatId - Идентификатор чата
   * @param {string} message - Текст сообщения пользователя
   * @returns {Promise<Object>} Объект сообщения от ИИ или об ошибке
   */
  const sendMessageToOllama = async (chatId, message) => {
    try {
      // Если пользователь авторизован, используем API сервис
      if (isAuthenticated()) {
        logClient('Отправка сообщения через API');
        return sendMessageToAPI(chatId, message);
      }
      
      // Если пользователь не авторизован, используем локальный чат и Ollama API
      logClient('Отправка сообщения через локальный Ollama API');
      
      setLoading(true);
      setError(null);
      
      // Находим чат для отправки сообщения
      const chat = chats.find(c => c.id === chatId);
      if (!chat) {
        const error = new Error(`Чат с ID ${chatId} не найден`);
        setError(error.message);
        logError('Ошибка при отправке сообщения', error);
        throw error;
      }
      
      // Добавляем сообщение пользователя в чат
      logUserAction(`Отправка сообщения в локальный чат (ID: ${chatId})`);
      const updatedChat = chatService.addMessage(chat, message, 'user');
      
      // Обновляем состояние чата 
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? updatedChat : c)
      );
      
      // Проверяем доступность API перед отправкой запроса
      const isAvailable = await ollamaService.checkApiAvailability();
      if (!isAvailable) {
        throw new Error('Ollama API недоступен. Убедитесь, что Ollama запущена и доступна.');
      }
      
      // Используем всю историю сообщений для создания контекста
      const messages = updatedChat.messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text
      }));
      
      // Отправляем запрос в Ollama API
      const response = await ollamaService.generateResponse(messages, selectedModel);
      
      // Добавляем ответ ИИ в чат
      const finalChat = chatService.addMessage(updatedChat, response, 'assistant');
      
      // Обновляем состояние чата
      setChats(prevChats => 
        prevChats.map(c => c.id === chatId ? finalChat : c)
      );
      
      setLoading(false);
      
      // Возвращаем последнее сообщение (от ИИ)
      return finalChat.messages[finalChat.messages.length - 1];
      
    } catch (error) {
      setError(`Ошибка при отправке сообщения: ${error.message}`);
      logError('Ошибка при отправке сообщения', error);
      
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
      
      setLoading(false);
      
      // Возвращаем сообщение об ошибке
      return updatedChat.messages[updatedChat.messages.length - 1];
    }
  };
  
  /**
   * Проверяет доступность API и обновляет состояние
   * 
   * @returns {Promise<boolean>} Доступен ли API
   */
  const checkApiAvailability = async () => {
    try {
      const available = await ollamaService.checkApiAvailability();
      setIsApiAvailable(available);
      return available;
    } catch (error) {
      setIsApiAvailable(false);
      logError('Ошибка при проверке доступности API', error);
      return false;
    }
  };
  
  /**
   * Получает список доступных моделей
   * 
   * @returns {Promise<string[]>} Список доступных моделей
   */
  const getAvailableModels = async () => {
    try {
      setLoading(true);
      const models = await ollamaService.getAvailableModels();
      return models;
    } catch (error) {
      logError('Ошибка при получении списка моделей', error);
      return [];
    } finally {
      setLoading(false);
    }
  };
  
  /**
   * Объект со значениями и методами, предоставляемыми через контекст.
   * 
   * @type {Object}
   */
  const value = {
    chats,
    loading,
    error,
    createChat,
    updateChat,
    deleteChat,
    selectedModel,
    setSelectedModel,
    sendMessage: sendMessageToOllama, // Алиас для удобства
    sendMessageToOllama,
    isApiAvailable,
    checkApiAvailability,
    getAvailableModels,
    refreshChats: loadChatsFromApi // Метод для принудительного обновления списка чатов
  };
  
  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};

export default ChatContext;
