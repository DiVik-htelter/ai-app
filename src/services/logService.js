/**
 * @fileoverview Сервис логирования для централизованной обработки и записи логов.
 * 
 * Обеспечивает запись логов как в файлы (WebApp.log и Serv.log),
 * так и в консоль браузера. Поддерживает разные уровни логирования
 * и форматирование сообщений.
 */

import { uiConfig } from './configService';

// Константы уровней логирования
export const LOG_LEVELS = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR'
};

// Константы типов логов
export const LOG_TYPES = {
  CLIENT: 'WebApp',
  SERVER: 'Serv'
};

/**
 * Базовая функция для логирования с указанием типа и уровня
 * 
 * @param {string} message - Сообщение для логирования
 * @param {string} level - Уровень логирования (DEBUG, INFO, WARN, ERROR)
 * @param {string} type - Тип лога (WebApp, Serv)
 * @param {Object} [data] - Дополнительные данные для логирования
 */
// Счетчик логов для периодического сохранения
let logCounter = 0;
const LOG_SAVE_THRESHOLD = 100; // Сохранять каждые 100 записей

/**
 * Сохраняет логи в файл на диск
 * @param {string} fileName - Имя файла
 * @param {string} content - Содержимое файла
 */
function saveLogsToFile(fileName, content) {
  try {
    // Создаем Blob с содержимым логов
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    
    // Создаем URL для Blob
    const url = URL.createObjectURL(blob);
    
    // Создаем элемент для скачивания
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = fileName;
    
    // Добавляем элемент на страницу и имитируем клик
    document.body.appendChild(a);
    a.click();
    
    // Очищаем ресурсы
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
    
    console.info(`Логи успешно сохранены в ${fileName}`);
  } catch (error) {
    console.error(`Ошибка при сохранении логов в файл ${fileName}:`, error);
  }
}

function logBase(message, level, type, data = null) {
  if (!message) return;
  
  // Формируем метку времени
  const timestamp = new Date().toISOString();
  
  // Формируем основное сообщение
  let logMessage = `[${timestamp}] [${level}] [${type}]: ${message}`;
  
  // Добавляем данные, если они есть
  if (data) {
    try {
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      logMessage += `\nData: ${dataString}`;
    } catch (error) {
      logMessage += `\nData: [Не удалось сериализовать данные: ${error.message}]`;
    }
  }
  
  // Выводим в консоль с соответствующим методом
  switch (level) {
    case LOG_LEVELS.ERROR:
      console.error(logMessage);
      break;
    case LOG_LEVELS.WARN:
      console.warn(logMessage);
      break;
    case LOG_LEVELS.DEBUG:
      console.debug(logMessage);
      break;
    default:
      console.log(logMessage);
  }
  
  // Сохраняем лог в файл через LocalStorage для демонстрации
  // (в реальном приложении здесь был бы API-вызов на бэкенд для записи в файл)
  const logType = type === LOG_TYPES.CLIENT ? 'WebApp' : 'Serv';
  const logsKey = `${logType}.log`;
  
  try {
    // Получаем текущие логи
    let logs = localStorage.getItem(logsKey) || '';
    
    // Добавляем новую запись
    logs = `${logMessage}\n${logs}`;
    
    // Ограничиваем размер логов в LocalStorage
    const maxLogSize = uiConfig.maxLogSize || 50000; // ~50KB
    if (logs.length > maxLogSize) {
      logs = logs.substring(0, maxLogSize);
    }
    
    // Сохраняем обновленные логи
    localStorage.setItem(logsKey, logs);
    
    // Инкрементируем счетчик логов
    logCounter++;
    
    // Периодически сохраняем логи в файл
    if (logCounter % LOG_SAVE_THRESHOLD === 0) {
      const fileName = type === LOG_TYPES.CLIENT ? 'Client.log' : 'Serv.log';
      
      // Добавляем заголовок с датой экспорта
      const header = `=== Экспорт логов ${new Date().toISOString()} ===\n\n`;
      
      // Сохраняем в файл
      saveLogsToFile(fileName, header + logs);
      
      console.info(`Логи автоматически экспортированы в файл ${fileName}`);
    }
  } catch (error) {
    console.error(`Ошибка при сохранении лога в ${logsKey}:`, error);
  }
}

/**
 * Логирует действия клиентской части приложения
 * 
 * @param {string} message - Сообщение для логирования
 * @param {string} level - Уровень логирования
 * @param {Object} [data] - Дополнительные данные
 */
export function logClient(message, level = LOG_LEVELS.INFO, data = null) {
  logBase(message, level, LOG_TYPES.CLIENT, data);
}

/**
 * Логирует действия серверной части приложения (взаимодействие с API)
 * 
 * @param {string} message - Сообщение для логирования
 * @param {string} level - Уровень логирования
 * @param {Object} [data] - Дополнительные данные
 */
export function logServer(message, level = LOG_LEVELS.INFO, data = null) {
  logBase(message, level, LOG_TYPES.SERVER, data);
}

/**
 * Логирует действия пользователя
 * 
 * @param {string} action - Действие пользователя
 * @param {Object} [data] - Дополнительные данные
 */
export function logUserAction(action, data = null) {
  logClient(`Пользователь: ${action}`, LOG_LEVELS.INFO, data);
}

/**
 * Логирует действия ИИ-агента
 * 
 * @param {string} action - Действие ИИ
 * @param {Object} [data] - Дополнительные данные
 */
export function logAIAction(action, data = null) {
  logClient(`ИИ: ${action}`, LOG_LEVELS.INFO, data);
}

/**
 * Логирует ошибки приложения
 * 
 * @param {string} message - Сообщение об ошибке
 * @param {Error|Object} [error] - Объект ошибки
 * @param {boolean} [isServer=false] - Флаг серверной ошибки
 */
/**
 * Логирует отладочные сообщения
 * 
 * @param {string} message - Отладочное сообщение
 * @param {Object} [data] - Дополнительные данные
 * @param {boolean} [isServer=false] - Флаг серверного лога
 */
export function logDebug(message, data = null, isServer = false) {
  const logFunc = isServer ? logServer : logClient;
  logFunc(message, LOG_LEVELS.DEBUG, data);
}

/**
 * Логирует информационные сообщения
 * 
 * @param {string} message - Информационное сообщение
 * @param {Object} [data] - Дополнительные данные
 * @param {boolean} [isServer=false] - Флаг серверного лога
 */
export function logInfo(message, data = null, isServer = false) {
  const logFunc = isServer ? logServer : logClient;
  logFunc(message, LOG_LEVELS.INFO, data);
}

export function logError(message, error = null, isServer = false) {
  const logFunc = isServer ? logServer : logClient;
  let errorData = null;
  
  if (error) {
    if (error instanceof Error) {
      errorData = {
        message: error.message,
        stack: error.stack,
        name: error.name
      };
    } else {
      errorData = error;
    }
  }
  
  logFunc(message, LOG_LEVELS.ERROR, errorData);
}

/**
 * Получает логи определенного типа
 * 
 * @param {string} type - Тип логов (WebApp или Serv)
 * @returns {string} Содержимое логов
 */
export function getLogs(type = LOG_TYPES.CLIENT) {
  const logType = type === LOG_TYPES.CLIENT ? 'WebApp' : 'Serv';
  return localStorage.getItem(`${logType}.log`) || '';
}

/**
 * Очищает логи определенного типа
 * 
 * @param {string} type - Тип логов (WebApp или Serv)
 */
export function clearLogs(type = LOG_TYPES.CLIENT) {
  const logType = type === LOG_TYPES.CLIENT ? 'WebApp' : 'Serv';
  localStorage.removeItem(`${logType}.log`);
  logClient(`Логи ${logType} очищены`);
}

export default {
  logClient,
  logServer,
  logUserAction,
  logAIAction,
  logDebug,
  logInfo,
  logError,
  getLogs,
  clearLogs,
  LOG_LEVELS,
  LOG_TYPES
};
