/**
 * @fileoverview Сервис для управления конфигурацией приложения.
 * 
 * Этот модуль предоставляет централизованный доступ к конфигурационным 
 * параметрам приложения, с возможностью загрузки из .env файлов.
 */

/**
 * Конфигурация для Ollama API
 */
export const ollamaConfig = {
  // Базовый URL для API Ollama через прокси Vite
  apiUrl: '/api/ollama',
  
  // Модель ИИ по умолчанию
  defaultModel: 'llama2',
  
  // Таймаут запроса в миллисекундах
  requestTimeout: 30000,
  
  // Максимальное количество повторных попыток при ошибке
  maxRetries: 2,
  
  // Задержка между повторными попытками в миллисекундах
  retryDelay: 1000,
};

/**
 * Конфигурация для хранения данных
 */
export const storageConfig = {
  // Ключ для хранения данных чатов в localStorage
  chatsStorageKey: 'ai_chat_app_chats',
  
  // Ключ для хранения настроек пользователя
  userSettingsKey: 'ai_chat_app_settings',
  
  // Максимальное количество сохраняемых сообщений в чате
  maxMessagesPerChat: 100,
};

/**
 * Конфигурация для UI
 */
export const uiConfig = {
  // Максимальная длина названия чата
  maxChatNameLength: 50,
  
  // Максимальная длина сообщения пользователя
  maxMessageLength: 4000,
  
  // Задержка анимации печати (мс)
  typingAnimationDelay: 20,
};

/**
 * Получает значение конфигурации с возможностью переопределения через process.env
 * 
 * @param {string} key - Ключ конфигурации
 * @param {*} defaultValue - Значение по умолчанию
 * @returns {*} Значение конфигурации
 */
export const getConfigValue = (key, defaultValue) => {
  // В браузере process.env доступен только во время сборки,
  // поэтому используем window.__ENV__ для динамической конфигурации
  if (typeof window !== 'undefined' && window.__ENV__ && window.__ENV__[key]) {
    return window.__ENV__[key];
  }
  
  // Для Vite используем import.meta.env
  if (import.meta.env && import.meta.env[key]) {
    return import.meta.env[key];
  }
  
  return defaultValue;
};

/**
 * Получает все конфигурационные параметры приложения
 * 
 * @returns {Object} Объект с конфигурацией
 */
export const getAllConfig = () => {
  return {
    ollama: ollamaConfig,
    storage: storageConfig,
    ui: uiConfig,
  };
};

export default {
  ollama: ollamaConfig,
  storage: storageConfig,
  ui: uiConfig,
  getConfigValue,
  getAllConfig,
};
