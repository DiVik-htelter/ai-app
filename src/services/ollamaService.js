/**
 * @fileoverview Сервис для взаимодействия с локальным Ollama API.
 * 
 * Этот модуль предоставляет функции для отправки запросов к локально установленному
 * Ollama и получения ответов от различных моделей ИИ.
 */

/**
 * Базовый URL для API Ollama через прокси Vite.
 * Использует прокси для избежания проблем с CORS.
 */
const OLLAMA_API_URL = '/api/ollama';

/**
 * Модель ИИ по умолчанию.
 * Можно изменить на любую другую модель, установленную в Ollama
 * Например: 'llama2', 'mistral', 'gemma' и т.д.
 */
const DEFAULT_MODEL = 'llama2';

/**
 * Отправляет запрос к Ollama API для генерации ответа.
 * 
 * @param {string} prompt - Текст запроса пользователя
 * @param {Array<Object>} context - Предыдущие сообщения для контекста (опционально)
 * @param {string} model - Название модели ИИ (по умолчанию используется DEFAULT_MODEL)
 * @returns {Promise<string>} Ответ от модели ИИ
 */
export const generateResponse = async (prompt, context = [], model = DEFAULT_MODEL) => {
  try {
    // Формируем контекст из предыдущих сообщений
    const messages = context.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text
    }));
    
    // Добавляем текущий запрос пользователя
    messages.push({
      role: 'user',
      content: prompt
    });
    
    // Отправляем запрос к Ollama API через прокси
    const response = await fetch(`${OLLAMA_API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        stream: false, // Получаем полный ответ, а не потоковый
      }),
    });

    if (!response.ok) {
      throw new Error(`Ошибка API: ${response.status}`);
    }

    const data = await response.json();
    return data.message?.content || 'Извините, не удалось получить ответ';
  } catch (error) {
    console.error('Ошибка при запросе к Ollama:', error);
    throw error;
  }
};

/**
 * Получает список доступных моделей из Ollama.
 * 
 * @returns {Promise<Array<string>>} Список названий доступных моделей
 */
export const getAvailableModels = async () => {
  try {
    const response = await fetch(`${OLLAMA_API_URL}/tags`);
    
    if (!response.ok) {
      throw new Error(`Ошибка API: ${response.status}`);
    }
    
    const data = await response.json();
    return data.models?.map(model => model.name) || [];
  } catch (error) {
    console.error('Ошибка при получении списка моделей:', error);
    return [];
  }
};
