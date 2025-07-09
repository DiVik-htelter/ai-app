/**
 * @fileoverview Сервис для взаимодействия с локальным API Ollama.
 * 
 * Предоставляет функции для генерации ответов через локальный инстанс Ollama API.
 */

import { ollamaConfig } from './configService';
import { logServer, logError, LOG_LEVELS } from './logService';

/**
 * Класс для ошибок API
 */
export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Базовый URL для Ollama API
 */
const OLLAMA_API_URL = ollamaConfig.baseUrl || 'http://localhost:11434/api';

/**
 * Модель ИИ по умолчанию
 */
const DEFAULT_MODEL = ollamaConfig.defaultModel || 'llama2';

// Записываем конфигурацию в лог
logServer('Инициализация Ollama сервиса', LOG_LEVELS.INFO, { 
  baseUrl: OLLAMA_API_URL, 
  defaultModel: DEFAULT_MODEL 
});

/**
 * Функция для отправки запроса с повторными попытками при ошибке
 * 
 * @param {string} url - URL для запроса
 * @param {Object} options - Опции для fetch
 * @param {number} [retries=3] - Количество повторных попыток
 * @param {number} [timeout=10000] - Таймаут в миллисекундах
 * @returns {Promise<Response>} - Ответ от сервера
 * @throws {ApiError} - Если произошла ошибка после всех повторных попыток
 */
async function fetchWithRetry(url, options, retries = 3, timeout = 40000) {
  let lastError;
  
  // Записываем в лог начало запроса
  logServer(`Отправка запроса: ${url}`, LOG_LEVELS.DEBUG, {
    method: options.method || 'GET',
    retries,
    timeout
  });
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Если это не первая попытка, записываем в лог
      if (attempt > 0) {
        logServer(`Повторная попытка #${attempt} для ${url}`, LOG_LEVELS.WARN);
      }
      
      // Создаем контроллер для возможности отмены запроса по таймауту
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      // Добавляем сигнал в опции
      const fetchOptions = {
        ...options,
        signal: controller.signal
      };
      
      // Отправляем запрос
      const response = await fetch(url, fetchOptions);
      
      // Отменяем таймер
      clearTimeout(timeoutId);
      
      // Проверяем статус ответа
      if (!response.ok) {
        throw new ApiError(
          `Ошибка HTTP: ${response.status} ${response.statusText}`, 
          response.status, 
          'HTTP_ERROR'
        );
      }
      
      // Записываем успешный ответ в лог
      logServer(`Успешный ответ от ${url}`, LOG_LEVELS.DEBUG, { 
        status: response.status,
        statusText: response.statusText 
      });
      
      // Вернуть успешный ответ
      return response;
      
    } catch (error) {
      lastError = error;
      
      // Записываем ошибку в лог
      logError(`Ошибка при запросе ${url} (попытка ${attempt+1}/${retries+1})`, error, true);
      
      // Если это ошибка таймаута или последняя попытка
      if (
        error.name === 'AbortError' ||
        attempt === retries ||
        // Некоторые ошибки не стоит повторять (например, 404)
        (error instanceof ApiError && [404, 400, 401, 403].includes(error.status))
      ) {
        // Выбрасываем ошибку наверх
        throw error;
      }
      
      // Ждем перед следующей попыткой (экспоненциальная задержка)
      const delay = Math.min(1000 * (2 ** attempt), 10000);
      logServer(`Ожидание ${delay}ms перед следующей попыткой`, LOG_LEVELS.DEBUG);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  // Если дошли сюда, значит все попытки не удались
  const finalError = lastError || new ApiError('Максимальное число попыток исчерпано', 0, 'MAX_RETRIES');
  logError(`Все попытки запроса ${url} исчерпаны`, finalError, true);
  throw finalError;
}

/**
 * Генерирует ответ на основе промпта пользователя.
 * 
 * @param {string} prompt - Запрос пользователя
 * @param {Array} context - Контекст из предыдущих сообщений
 * @param {string} model - Модель для генерации ответа
 * @returns {Promise<string>} Сгенерированный ответ
 */
export const generateResponse = async (prompt, context = [], model = DEFAULT_MODEL) => {
  try {
    // Логируем начало генерации ответа
    logServer('Запрос генерации ответа', LOG_LEVELS.INFO, { 
      model, 
      promptLength: prompt?.length, 
      contextMessages: context?.length 
    });
    
    // Валидация входных данных
    if (!prompt || typeof prompt !== 'string') {
      throw new ApiError('Запрос не может быть пустым', 400, 'INVALID_INPUT');
    }
    
    // Формируем контекст для запроса
    const messages = context.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text
    }));
    
    // Добавляем текущий запрос пользователя
    messages.push({
      role: 'user',
      content: prompt
    });
    
    // Формируем параметры запроса к API
    const payload = {
      model,
      messages,
      stream: false,
      options: {
        temperature: 0.7,
        top_p: 0.9,
        frequency_penalty: 0.0
      }
    };
    
    // Отправляем запрос с повторными попытками и увеличенным таймаутом
    const response = await fetchWithRetry(`${OLLAMA_API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    }, 3, 40000); // 40 секунд таймаут для генерации ответа
    
    // Парсим ответ
    const data = await response.json();
    
    // Проверяем структуру ответа
    if (!data.message || !data.message.content) {
      throw new ApiError('Неожиданный формат ответа', 500, 'UNEXPECTED_RESPONSE');
    }
    
    // Логируем успешное получение ответа
    logServer('Ответ успешно получен', LOG_LEVELS.INFO, { 
      model, 
      responseLength: data.message.content.length
    });
    
    // Возвращаем содержимое ответа
    return data.message.content;
    
  } catch (error) {
    // Структурированное логирование ошибок
    logError('Ошибка при генерации ответа', error, true);
    
    // Пробрасываем ошибку дальше
    throw error;
  }
};

/**
 * Возвращает список доступных моделей в Ollama.
 * 
 * @returns {Promise<string[]>} Массив с названиями доступных моделей
 */
export const getAvailableModels = async () => {
  logServer('Запрос на получение списка моделей', LOG_LEVELS.INFO);
  
  try {
    // Отправляем запрос с повторными попытками
    const response = await fetchWithRetry(`${OLLAMA_API_URL}/tags`, { method: 'GET' });
    const data = await response.json();
    
    // Проверяем формат ответа
    if (!data.models || !Array.isArray(data.models)) {
      logServer('Неожиданный формат ответа при получении моделей', LOG_LEVELS.WARN, data);
      return [];
    }
    
    // Фильтруем только валидные модели
    const validModels = data.models
      .filter(model => model && model.name && typeof model.name === 'string')
      .map(model => model.name);
    
    logServer('Успешно получены модели', LOG_LEVELS.INFO, { 
      count: validModels.length, 
      models: validModels 
    });
    
    return validModels;
      
  } catch (error) {
    // Структурированное логирование ошибок
    logError('Ошибка при получении списка моделей', error, true);
    
    // В случае ошибки возвращаем пустой массив
    return [];
  }
};

/**
 * Проверяет доступность Ollama API
 * 
 * @returns {Promise<boolean>} Доступен ли API
 */
export const checkApiAvailability = async () => {
  logServer('Проверка доступности Ollama API', LOG_LEVELS.INFO, {
    url: `${OLLAMA_API_URL}/version`
  });
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 40000); // Увеличенный таймаут для стабильности работы
    
    const response = await fetch(`${OLLAMA_API_URL}/version`, { 
      method: 'GET',
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      logServer('Сервер Ollama недоступен - ответ с ошибкой', LOG_LEVELS.WARN, {
        status: response.status,
        statusText: response.statusText
      });
      return false;
    }
    
    const data = await response.json();
    const isAvailable = Boolean(data.version);
    
    if (isAvailable) {
      logServer('Сервер Ollama доступен', LOG_LEVELS.INFO, { version: data.version });
    } else {
      logServer('Сервер Ollama ответил, но версия не найдена', LOG_LEVELS.WARN);
    }
    
    return isAvailable;
  } catch (error) {
    logError('Ошибка при проверке доступности API', error, true);
    return false;
  }
};

// Экспортируем все функции по умолчанию
export default {
  generateResponse,
  getAvailableModels,
  checkApiAvailability,
  DEFAULT_MODEL,
  ApiError
};
