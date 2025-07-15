/**
 * @fileoverview Сервис для работы с API чатов на бэкенде через JWT-авторизацию.
 */

import { apiRequest, getAuthHeaders } from './authService';
import { logClient, logError, logUserAction, logAIAction, LOG_LEVELS } from './logService';

// Базовый URL API бэкенда
const API_URL = '/api/v1';

/**
 * Класс для валидации данных
 */
class ValidationError extends Error {
  constructor(message, code = 'VALIDATION_ERROR') {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    
    // Логируем ошибку валидации
    logError(`Ошибка валидации: ${message}`, this);
  }
}

/**
 * Валидирует сообщение перед сохранением
 * 
 * @param {string} text - Текст сообщения
 * @throws {ValidationError} Если сообщение не проходит валидацию
 */
const validateMessage = (text) => {
  if (!text || typeof text !== 'string') {
    throw new ValidationError('Текст сообщения должен быть непустой строкой');
  }
  
  if (text.trim().length === 0) {
    throw new ValidationError('Текст сообщения не может быть пустым');
  }
  
  if (text.length > 4000) {
    throw new ValidationError('Текст сообщения слишком длинный (максимум 4000 символов)');
  }
};

/**
 * Валидирует название чата перед сохранением
 * 
 * @param {string} name - Название чата
 * @throws {ValidationError} Если название не проходит валидацию
 */
const validateChatName = (name) => {
  if (!name || typeof name !== 'string') {
    throw new ValidationError('Название чата должно быть непустой строкой');
  }
  
  if (name.trim().length === 0) {
    throw new ValidationError('Название чата не может быть пустым');
  }
  
  if (name.length > 50) {
    throw new ValidationError('Название чата слишком длинное (максимум 50 символов)');
  }
};

/**
 * Загружает список чатов с бэкенда
 * 
 * @returns {Promise<Array>} Промис с массивом чатов
 */
export const loadChats = async () => {
  logClient('Загрузка чатов с бэкенда', LOG_LEVELS.DEBUG);
  
  try {
    const result = await apiRequest('/chats/');
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось загрузить чаты');
    }
    
    logClient('Чаты успешно загружены с бэкенда', LOG_LEVELS.INFO, { count: result.data.length });
    return result.data;
  } catch (error) {
    logError('Ошибка при загрузке чатов с бэкенда', error.message);
    throw new Error(`Не удалось загрузить чаты: ${error.message}`);
  }
};

/**
 * Загружает детали конкретного чата с бэкенда
 * 
 * @param {string} chatId - ID чата для загрузки
 * @returns {Promise<Object>} Промис с объектом чата
 */
export const loadChatDetails = async (chatId) => {
  logClient(`Загрузка деталей чата (ID: ${chatId}) с бэкенда`, LOG_LEVELS.DEBUG);
  
  try {
    const result = await apiRequest(`/chats/${chatId}/`);
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось загрузить детали чата');
    }
    
    logClient(`Детали чата "${result.data.name}" успешно загружены`, LOG_LEVELS.INFO, { chatId });
    return result.data;
  } catch (error) {
    logError(`Ошибка при загрузке деталей чата (ID: ${chatId})`, error.message);
    throw new Error(`Не удалось загрузить детали чата: ${error.message}`);
  }
};

/**
 * Загружает сообщения чата с бэкенда
 * 
 * @param {string} chatId - ID чата
 * @returns {Promise<Array>} Промис с массивом сообщений
 */
export const loadChatMessages = async (chatId) => {
  logClient(`Загрузка сообщений чата (ID: ${chatId}) с бэкенда`, LOG_LEVELS.DEBUG);
  
  try {
    const result = await apiRequest(`/chats/${chatId}/messages/`);
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось загрузить сообщения чата');
    }
    
    logClient(`Сообщения чата (ID: ${chatId}) успешно загружены`, LOG_LEVELS.INFO, { 
      chatId,
      count: result.data.length 
    });
    return result.data;
  } catch (error) {
    logError(`Ошибка при загрузке сообщений чата (ID: ${chatId})`, error.message);
    throw new Error(`Не удалось загрузить сообщения чата: ${error.message}`);
  }
};

/**
 * Создает новый чат на бэкенде
 * 
 * @param {string} name - Название нового чата
 * @returns {Promise<Object>} Промис с созданным чатом
 * @throws {ValidationError} Если название чата не проходит валидацию
 */
export const createChat = async (name) => {
  logUserAction(`Создание нового чата: "${name}"`);
  
  try {
    // Валидация названия чата
    validateChatName(name);
    
    // Создаем объект нового чата
    const chatData = {
      name,
      description: 'Чат создан через AI Chat App'
    };
    
    // Отправляем запрос на создание чата
    const result = await apiRequest('/chats/', {
      method: 'POST',
      body: JSON.stringify(chatData)
    });
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось создать чат');
    }
    
    const newChat = result.data;
    
    logClient(`Новый чат "${newChat.name}" (ID: ${newChat.id}) успешно создан`, LOG_LEVELS.INFO, {
      chatId: newChat.id,
      timestamp: newChat.created_at
    });
    
    return newChat;
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError(`Ошибка при создании чата "${name}"`, error.message);
    throw new Error(`Ошибка при создании чата: ${error.message}`);
  }
};

/**
 * Добавляет сообщение в чат на бэкенде
 * 
 * @param {string} chatId - ID чата
 * @param {string} text - Текст сообщения
 * @param {string} sender - Отправитель (user, ai или system)
 * @returns {Promise<Object>} Промис с созданным сообщением
 */
export const addMessage = async (chatId, text, sender = 'user') => {
  logUserAction(`Добавление сообщения в чат (ID: ${chatId})`, { sender });
  
  try {
    // Валидация текста сообщения
    validateMessage(text);
    
    // Создаем объект нового сообщения
    const messageData = {
      chat: chatId,
      text,
      sender
    };
    
    // Отправляем запрос на создание сообщения
    const result = await apiRequest(`/chats/${chatId}/messages/`, {
      method: 'POST',
      body: JSON.stringify(messageData)
    });
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось добавить сообщение');
    }
    
    const newMessage = result.data;
    
    logClient(`Сообщение успешно добавлено в чат (ID: ${chatId})`, LOG_LEVELS.INFO, {
      chatId,
      messageId: newMessage.id,
      sender,
      timestamp: newMessage.created_at
    });
    
    return newMessage;
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError(`Ошибка при добавлении сообщения в чат (ID: ${chatId})`, error.message);
    throw new Error(`Ошибка при добавлении сообщения: ${error.message}`);
  }
};

/**
 * Отправляет сообщение пользователя и получает ответ от ИИ
 * 
 * @param {string} chatId - ID чата
 * @param {string} message - Текст сообщения пользователя
 * @returns {Promise<Object>} Промис с ответом ИИ
 */
export const sendMessageAndGetResponse = async (chatId, message) => {
  logUserAction(`Отправка сообщения и получение ответа от ИИ для чата (ID: ${chatId})`);
  
  try {
    // Добавляем сообщение пользователя
    const userMessage = await addMessage(chatId, message, 'user');
    
    try {
      // В будущем здесь будет обращение к ИИ API через бэкенд
      // А пока что просто создаем ответ ИИ с небольшой задержкой
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Создаем ответ ИИ
      const aiResponse = await addMessage(chatId, `Ответ ИИ на сообщение: ${message}`, 'ai');
      
      logAIAction(`ИИ ответил на сообщение в чате (ID: ${chatId})`, {
        chatId,
        messageId: aiResponse.id,
        timestamp: aiResponse.created_at
      });
      
      return aiResponse;
    } catch (error) {
      // Логируем ошибку при получении ответа от ИИ
      logError('Ошибка при получении ответа от ИИ', error.message);
      
      // Добавляем сообщение об ошибке в чат
      const errorMessage = `Ошибка при получении ответа: ${error.message || 'Неизвестная ошибка'}`;
      await addMessage(chatId, errorMessage, 'system');
      
      logClient('Сообщение об ошибке добавлено в чат', LOG_LEVELS.WARN, {
        chatId,
        error: error.message || 'Неизвестная ошибка'
      });
      
      throw error;
    }
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError('Ошибка при отправке сообщения', error.message);
    throw new Error(`Не удалось отправить сообщение: ${error.message}`);
  }
};

/**
 * Обновляет существующий чат на бэкенде
 * 
 * @param {string} chatId - ID чата для обновления
 * @param {Object} updates - Объект с обновлениями
 * @returns {Promise<Object>} Промис с обновленным чатом
 */
export const updateChat = async (chatId, updates) => {
  logUserAction(`Обновление чата (ID: ${chatId})`, { updates });
  
  try {
    if (updates.name) {
      validateChatName(updates.name);
    }
    
    // Отправляем запрос на обновление чата
    const result = await apiRequest(`/chats/${chatId}/`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось обновить чат');
    }
    
    const updatedChat = result.data;
    
    logClient(`Чат "${updatedChat.name}" (ID: ${chatId}) успешно обновлен`, LOG_LEVELS.INFO, {
      chatId,
      updates: Object.keys(updates),
      timestamp: updatedChat.updated_at
    });
    
    return updatedChat;
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError(`Ошибка при обновлении чата (ID: ${chatId})`, error.message);
    throw new Error(`Ошибка при обновлении чата: ${error.message}`);
  }
};

/**
 * Удаляет чат на бэкенде
 * 
 * @param {string} chatId - ID чата для удаления
 * @returns {Promise<boolean>} Промис с результатом операции
 */
export const deleteChat = async (chatId) => {
  logUserAction(`Запрос на удаление чата (ID: ${chatId})`);
  
  try {
    if (!chatId) {
      throw new ValidationError('Требуется ID чата для удаления');
    }
    
    // Отправляем запрос на удаление чата
    const result = await apiRequest(`/chats/${chatId}/`, {
      method: 'DELETE'
    });
    
    // DELETE обычно возвращает 204 No Content, поэтому проверяем по-другому
    if (result === false) {
      throw new Error(result.error || 'Не удалось удалить чат');
    }
    
    logClient(`Чат (ID: ${chatId}) успешно удален`, LOG_LEVELS.INFO, {
      chatId,
      timestamp: new Date().toISOString()
    });
    
    return true;
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError(`Ошибка при удалении чата (ID: ${chatId})`, error.message);
    throw new Error(`Ошибка при удалении чата: ${error.message}`);
  }
};

/**
 * Добавляет пользователя в чат (делится чатом)
 * 
 * @param {string} chatId - ID чата
 * @param {string} email - Email пользователя для добавления
 * @returns {Promise<Object>} Промис с результатом операции
 */
export const shareChat = async (chatId, email) => {
  logUserAction(`Запрос на добавление пользователя ${email} в чат (ID: ${chatId})`);
  
  try {
    const shareData = {
      chat: chatId,
      email
    };
    
    // Отправляем запрос на добавление пользователя
    const result = await apiRequest('/chat-sharing/', {
      method: 'POST',
      body: JSON.stringify(shareData)
    });
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось поделиться чатом');
    }
    
    logClient(`Пользователь ${email} успешно добавлен в чат (ID: ${chatId})`, LOG_LEVELS.INFO, {
      chatId,
      email,
      timestamp: new Date().toISOString()
    });
    
    return result.data;
  } catch (error) {
    logError(`Ошибка при добавлении пользователя ${email} в чат (ID: ${chatId})`, error.message);
    throw new Error(`Ошибка при добавлении пользователя: ${error.message}`);
  }
};

/**
 * Удаляет пользователя из чата
 * 
 * @param {string} sharingId - ID записи о доступе
 * @returns {Promise<boolean>} Промис с результатом операции
 */
export const removeChatAccess = async (sharingId) => {
  logUserAction(`Запрос на удаление доступа (ID: ${sharingId})`);
  
  try {
    // Отправляем запрос на удаление доступа
    const result = await apiRequest(`/chat-sharing/${sharingId}/`, {
      method: 'DELETE'
    });
    
    // DELETE обычно возвращает 204 No Content, поэтому проверяем по-другому
    if (result === false) {
      throw new Error(result.error || 'Не удалось удалить доступ');
    }
    
    logClient(`Доступ (ID: ${sharingId}) успешно удален`, LOG_LEVELS.INFO, {
      sharingId,
      timestamp: new Date().toISOString()
    });
    
    return true;
  } catch (error) {
    logError(`Ошибка при удалении доступа (ID: ${sharingId})`, error.message);
    throw new Error(`Ошибка при удалении доступа: ${error.message}`);
  }
};

/**
 * Получает список пользователей, имеющих доступ к чату
 * 
 * @param {string} chatId - ID чата
 * @returns {Promise<Array>} Промис с массивом записей о доступе
 */
export const getChatSharing = async (chatId) => {
  logClient(`Загрузка списка доступов к чату (ID: ${chatId})`, LOG_LEVELS.DEBUG);
  
  try {
    const result = await apiRequest(`/chats/${chatId}/sharing/`);
    
    if (!result.success) {
      throw new Error(result.error || 'Не удалось загрузить список доступов');
    }
    
    logClient(`Список доступов к чату (ID: ${chatId}) успешно загружен`, LOG_LEVELS.INFO, { 
      chatId,
      count: result.data.length 
    });
    
    return result.data;
  } catch (error) {
    logError(`Ошибка при загрузке списка доступов к чату (ID: ${chatId})`, error.message);
    throw new Error(`Не удалось загрузить список доступов: ${error.message}`);
  }
};

export default {
  loadChats,
  loadChatDetails,
  loadChatMessages,
  createChat,
  addMessage,
  sendMessageAndGetResponse,
  updateChat,
  deleteChat,
  shareChat,
  removeChatAccess,
  getChatSharing
};
