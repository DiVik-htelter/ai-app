/**
 * @fileoverview Сервис для управления чатами и сообщениями.
 * 
 * Предоставляет методы для создания, чтения, обновления и удаления чатов,
 * а также управления сообщениями в чатах.
 */

import { v4 as uuidv4 } from 'uuid';
import { storageConfig } from './configService';
import ollamaService from './ollamaService';
import { logClient, logError, logUserAction, logAIAction, LOG_LEVELS } from './logService';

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
 * Загружает чаты из localStorage
 * 
 * @returns {Array} Массив чатов
 */
export const loadChats = () => {
  logClient('Загрузка чатов из локального хранилища', LOG_LEVELS.DEBUG);
  
  try {
    const chatsJson = localStorage.getItem(storageConfig.chatsStorageKey);
    const chats = chatsJson ? JSON.parse(chatsJson) : [];
    
    logClient('Чаты успешно загружены', LOG_LEVELS.INFO, { count: chats.length });
    return chats;
  } catch (error) {
    logError('Ошибка при загрузке чатов из localStorage', error);
    return [];
  }
};

/**
 * Сохраняет чаты в localStorage
 * 
 * @param {Array} chats - Массив чатов для сохранения
 */
export const saveChats = (chats) => {
  logClient('Сохранение чатов в локальное хранилище', LOG_LEVELS.DEBUG, { count: chats.length });
  
  try {
    localStorage.setItem(storageConfig.chatsStorageKey, JSON.stringify(chats));
    logClient('Чаты успешно сохранены', LOG_LEVELS.INFO, { count: chats.length });
  } catch (error) {
    logError('Ошибка при сохранении чатов в localStorage', error);
    throw new Error('Не удалось сохранить чаты. Возможно, превышен лимит localStorage.');
  }
};

/**
 * Создает новый чат
 * 
 * @param {string} name - Название нового чата
 * @returns {Object} Созданный чат
 * @throws {ValidationError} Если название чата не проходит валидацию
 */
export const createChat = (name) => {
  logUserAction(`Создание нового чата: "${name}"`);
  
  try {
    // Валидируем название чата
    validateChatName(name);
    
    // Создаем объект нового чата
    const chatId = uuidv4();
    const newChat = {
      id: chatId,
      name: name.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    
    logClient(`Чат "${name}" успешно создан`, LOG_LEVELS.INFO, { 
      chatId, 
      timestamp: newChat.createdAt 
    });
    
    return newChat;
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error; 
    }
    
    logError(`Ошибка при создании чата "${name}"`, error);
    throw new Error(`Ошибка при создании чата: ${error.message}`);
  }
};

/**
 * Добавляет сообщение в чат
 * 
 * @param {Object} chat - Объект чата
 * @param {string} text - Текст сообщения
 * @param {string} sender - Отправитель (user, ai или error)
 * @returns {Object} Обновленный чат
 */
export const addMessage = (chat, text, sender = 'user') => {
  logClient(`Добавление ${sender === 'user' ? 'пользовательского' : sender === 'ai' ? 'ИИ' : 'системного'} сообщения в чат`, LOG_LEVELS.DEBUG, {
    chatId: chat?.id,
    chatName: chat?.name,
    sender,
    textLength: text?.length
  });
  
  try {
    if (!chat) {
      throw new ValidationError('Чат не определен');
    }
    
    validateMessage(text);
    
    // Создаем новое сообщение
    const messageId = uuidv4();
    const newMessage = {
      id: messageId,
      text,
      sender,
      timestamp: new Date().toISOString()
    };
    
    // Обновляем чат с новым сообщением
    const updatedChat = {
      ...chat,
      messages: [...(chat.messages || []), newMessage],
      updatedAt: new Date().toISOString()
    };
    
    // Логируем разные типы сообщений по-разному
    if (sender === 'user') {
      logUserAction('Сообщение пользователя добавлено в чат', {
        chatId: updatedChat.id,
        messageId: messageId,
        timestamp: newMessage.timestamp
      });
    } else if (sender === 'ai') {
      logAIAction('Ответ ИИ добавлен в чат', {
        chatId: updatedChat.id,
        messageId: messageId,
        timestamp: newMessage.timestamp
      });
    } else {
      // Системные сообщения или ошибки
      logClient('Системное сообщение добавлено в чат', LOG_LEVELS.INFO, {
        chatId: updatedChat.id,
        messageId: messageId,
        type: sender,
        timestamp: newMessage.timestamp
      });
    }
    
    return updatedChat;
    
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError('Ошибка при добавлении сообщения в чат', error);
    throw new Error(`Не удалось добавить сообщение: ${error.message}`);
  }
};

/**
 * Отправляет сообщение пользователя и получает ответ от ИИ
 * 
 * @param {Object} chat - Объект чата
 * @param {string} message - Текст сообщения пользователя
 * @param {string} model - Модель ИИ
 * @returns {Promise<Object>} Промис с обновленным чатом
 */
export const sendMessageAndGetResponse = async (chat, message, model) => {
  logUserAction(`Отправка сообщения в чат "${chat?.name}" и ожидание ответа от ИИ`, { 
    chatId: chat?.id, 
    model, 
    messageLength: message?.length 
  });
  
  try {
    validateMessage(message);
    
    // Добавляем сообщение пользователя
    let updatedChat = addMessage(chat, message, 'user');
    logUserAction(`Пользовательское сообщение добавлено в чат`, { 
      chatId: updatedChat.id, 
      messageId: updatedChat.messages[updatedChat.messages.length - 1].id 
    });
    
    try {
      logClient('Ожидание ответа от ИИ...', LOG_LEVELS.INFO, { model });
      
      // Получаем ответ от ИИ с использованием контекста предыдущих сообщений
      const contextMessages = updatedChat.messages.slice(-10);
      const aiResponse = await ollamaService.generateResponse(
        message,
        contextMessages, // Используем последние 10 сообщений для контекста
        model
      );
      
      logAIAction('Получен ответ от ИИ', { 
        model, 
        responseLength: aiResponse.length, 
        chatId: updatedChat.id 
      });
      
      // Добавляем ответ ИИ в чат
      updatedChat = addMessage(updatedChat, aiResponse, 'ai');
      
      logClient(`Ответ ИИ добавлен в чат "${updatedChat.name}"`, LOG_LEVELS.INFO, { 
        chatId: updatedChat.id,
        messageId: updatedChat.messages[updatedChat.messages.length - 1].id,
        timestamp: updatedChat.updatedAt
      });
      
    } catch (error) {
      // Логируем ошибку при получении ответа от ИИ
      logError('Ошибка при получении ответа от ИИ', error);
      
      // Добавляем сообщение об ошибке в чат
      const errorMessage = `Ошибка при получении ответа: ${error.message || 'Неизвестная ошибка'}`;
      updatedChat = addMessage(updatedChat, errorMessage, 'error');
      
      logClient('Сообщение об ошибке добавлено в чат', LOG_LEVELS.WARN, {
        chatId: updatedChat.id,
        error: error.message || 'Неизвестная ошибка'
      });
    }
    
    return updatedChat;
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError('Ошибка при отправке сообщения', error);
    throw new Error(`Не удалось отправить сообщение: ${error.message}`);
  }
};

/**
 * Обновляет существующий чат
 * 
 * @param {Object} chat - Объект чата для обновления
 * @param {Object} updates - Объект с обновлениями
 * @returns {Object} Обновленный чат
 */
export const updateChat = (chat, updates) => {
  logUserAction(`Обновление чата: "${chat?.name}" (ID: ${chat?.id})`, { updates });
  
  try {
    if (!chat || !chat.id) {
      throw new ValidationError('Недопустимый чат для обновления');
    }

    if (updates.name) {
      validateChatName(updates.name);
    }
    
    // Создаем обновленный чат с новой датой обновления
    const updatedChat = {
      ...chat,
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    logClient(`Чат "${updatedChat.name}" (ID: ${updatedChat.id}) успешно обновлен`, LOG_LEVELS.INFO, {
      chatId: updatedChat.id,
      updates: Object.keys(updates),
      timestamp: updatedChat.updatedAt
    });
    
    return updatedChat;
  } catch (error) {
    if (error instanceof ValidationError) {
      // Ошибка уже залогирована в конструкторе ValidationError
      throw error;
    }
    
    logError(`Ошибка при обновлении чата "${chat?.name}" (ID: ${chat?.id})`, error);
    throw new Error(`Ошибка при обновлении чата: ${error.message}`);
  }
};

/**
 * Удаляет чат по ID
 * 
 * @param {string} chatId - ID чата для удаления
 * @param {Array} chats - Массив всех чатов
 * @returns {Array} Обновленный массив чатов без удаленного
 */
export const deleteChat = (chatId, chats) => {
  logUserAction(`Запрос на удаление чата (ID: ${chatId})`);
  
  if (!chatId) {
    const error = new ValidationError('Требуется ID чата для удаления');
    throw error;
  }
  
  // Проверяем, что чат существует
  const chat = chats.find(c => c.id === chatId);
  if (!chat) {
    const error = new ValidationError(`Чат с ID ${chatId} не найден`);
    throw error;
  }
  
  // Фильтруем массив чатов, исключая удаляемый чат
  const updatedChats = chats.filter(c => c.id !== chatId);
  
  logClient(`Чат "${chat.name}" (ID: ${chatId}) успешно удален`, LOG_LEVELS.INFO, {
    chatId,
    timestamp: new Date().toISOString()
  });
  
  return updatedChats;
};

export default {
  loadChats,
  saveChats,
  createChat,
  addMessage,
  sendMessageAndGetResponse,
  updateChat,
  deleteChat,
};
