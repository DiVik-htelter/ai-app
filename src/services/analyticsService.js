/**
 * Сервис аналитики для фронтенд-приложения AI Chat
 * Интегрирует сбор метрик и отслеживание пользовательских действий
 */

// Флаг для отключения аналитики в development режиме
const DISABLE_ANALYTICS = process.env.NODE_ENV === 'development' && !process.env.REACT_APP_FORCE_ANALYTICS;

/**
 * Инициализирует аналитические сервисы
 * @param {Object} options - Настройки инициализации
 */
export const initializeAnalytics = (options = {}) => {
  try {
    if (DISABLE_ANALYTICS) {
      console.log('[Analytics] Аналитика отключена в режиме разработки');
      return;
    }
    
    // Инициализация Sentry для фронтенда
    if (options.sentry) {
      initSentry();
    }
    
    // Инициализация Google Analytics
    if (options.googleAnalytics && process.env.REACT_APP_GA_ID) {
      initGoogleAnalytics();
    }
    
    console.log('[Analytics] Сервисы аналитики успешно инициализированы');
  } catch (error) {
    console.error('[Analytics] Ошибка инициализации аналитики:', error);
  }
};

/**
 * Инициализирует Sentry для мониторинга ошибок
 */
const initSentry = () => {
  try {
    import('@sentry/react').then(Sentry => {
      Sentry.init({
        dsn: process.env.REACT_APP_SENTRY_DSN,
        integrations: [
          new Sentry.BrowserTracing(),
          new Sentry.Replay()
        ],
        // Настройки производительности
        tracesSampleRate: 0.1,
        replaysSessionSampleRate: 0.1,
        replaysOnErrorSampleRate: 1.0,
        
        // Настройки среды
        environment: process.env.NODE_ENV,
        release: process.env.REACT_APP_VERSION || 'development',
      });
      
      console.log('[Sentry] Мониторинг ошибок успешно инициализирован');
    });
  } catch (error) {
    console.error('[Sentry] Ошибка инициализации:', error);
  }
};

/**
 * Инициализирует Google Analytics
 */
const initGoogleAnalytics = () => {
  try {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${process.env.REACT_APP_GA_ID}`;
    document.head.appendChild(script);
    
    window.dataLayer = window.dataLayer || [];
    window.gtag = function() {
      window.dataLayer.push(arguments);
    };
    
    window.gtag('js', new Date());
    window.gtag('config', process.env.REACT_APP_GA_ID, {
      send_page_view: false // Страницы будем отслеживать вручную при переходах
    });
    
    console.log('[GA] Google Analytics успешно инициализирован');
  } catch (error) {
    console.error('[GA] Ошибка инициализации Google Analytics:', error);
  }
};

/**
 * Отслеживает событие в аналитике
 * @param {string} category - Категория события
 * @param {string} action - Действие события
 * @param {Object} params - Дополнительные параметры
 */
export const trackEvent = (category, action, params = {}) => {
  if (DISABLE_ANALYTICS) {
    console.log(`[Analytics] Событие: ${category}.${action}`, params);
    return;
  }
  
  try {
    // Google Analytics
    if (window.gtag) {
      window.gtag('event', action, {
        event_category: category,
        ...params
      });
    }
    
    // Отправка события на бэкенд для аналитики
    if (params.sendToBackend !== false) {
      sendEventToBackend(category, action, params);
    }
  } catch (error) {
    console.error(`[Analytics] Ошибка при отправке события ${category}.${action}:`, error);
  }
};

/**
 * Отслеживает просмотр страницы
 * @param {string} pageName - Название страницы
 * @param {Object} params - Дополнительные параметры
 */
export const trackPageView = (pageName, params = {}) => {
  if (DISABLE_ANALYTICS) {
    console.log(`[Analytics] Просмотр страницы: ${pageName}`, params);
    return;
  }
  
  try {
    // Google Analytics
    if (window.gtag) {
      window.gtag('event', 'page_view', {
        page_title: pageName,
        page_location: window.location.href,
        page_path: window.location.pathname,
        ...params
      });
    }
    
    // Отправка события на бэкенд
    trackEvent('navigation', 'page_view', { page: pageName, ...params, sendToBackend: true });
  } catch (error) {
    console.error(`[Analytics] Ошибка при отслеживании страницы ${pageName}:`, error);
  }
};

/**
 * Отправляет событие аналитики на бэкенд
 */
const sendEventToBackend = async (category, action, params = {}) => {
  try {
    const response = await fetch('/api/analytics/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: JSON.stringify({
        category,
        action,
        properties: params,
        timestamp: new Date().toISOString()
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }
  } catch (error) {
    console.error('[Analytics] Ошибка при отправке события на бэкенд:', error);
  }
};

// Специфичные события для чата
export const chatEvents = {
  // Отслеживает создание нового чата
  createChat: (chatName) => {
    trackEvent('chat', 'create', { chat_name: chatName });
  },
  
  // Отслеживает отправку сообщения
  sendMessage: (chatId, messageLength) => {
    trackEvent('chat', 'send_message', { 
      chat_id: chatId,
      message_length: messageLength 
    });
  },
  
  // Отслеживает получение ответа от ИИ
  receiveAiResponse: (chatId, responseLength, responseTime) => {
    trackEvent('chat', 'receive_ai_response', {
      chat_id: chatId,
      response_length: responseLength,
      response_time: responseTime
    });
  }
};

// Экспорт основного объекта сервиса
export default {
  initialize: initializeAnalytics,
  trackEvent,
  trackPageView,
  chatEvents
};
