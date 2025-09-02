/**
 * Сервис для авторизации и управления JWT-токенами.
 * Реализует полный цикл работы с аутентификацией:
 * - Регистрация
 * - Вход
 * - Выход
 * - Хранение и обновление токенов
 * - Получение данных профиля
 */
import { logError, logInfo } from './logService';

// Базовый URL API бэкенда
const API_URL = 'http://localhost:8000/api/v1';

// Ключи для хранения токенов в localStorage
const ACCESS_TOKEN_KEY = 'ai_chat_access_token';
const REFRESH_TOKEN_KEY = 'ai_chat_refresh_token';
const USER_DATA_KEY = 'ai_chat_user';

/**
 * Регистрирует нового пользователя.
 * @param {Object} userData - Данные пользователя для регистрации
 * @returns {Promise<Object>} - Объект с результатом регистрации
 */
export const register = async (userData) => {
    try {
        logInfo('Попытка регистрации пользователя', userData.email);
        
        const response = await fetch(`${API_URL}/register/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData),
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Ошибка при регистрации');
        }
        
        logInfo('Пользователь успешно зарегистрирован', userData.email);
        return { success: true, data };
        
    } catch (error) {
        logError('Ошибка при регистрации', error.message);
        return { success: false, error: error.message };
    }
};

/**
 * Выполняет вход пользователя с использованием JWT.
 * @param {string} email - Email пользователя
 * @param {string} password - Пароль пользователя
 * @returns {Promise<Object>} - Объект с результатом авторизации
 */
export const login = async (email, password) => {
    try {
        logInfo('Попытка входа пользователя', email);
        
        const response = await fetch(`${API_URL}/token/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Неверный email или пароль');
        }
        
        // Сохраняем токены в localStorage
        localStorage.setItem(ACCESS_TOKEN_KEY, data.access);
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
        
        // Получаем данные пользователя
        const userData = await fetchUserData();
        
        logInfo('Пользователь успешно вошел в систему', email);
        return { success: true, user: userData };
        
    } catch (error) {
        logError('Ошибка при входе', error.message);
        return { success: false, error: error.message };
    }
};

/**
 * Выполняет выход пользователя и очистку данных сессии.
 * @returns {Promise<Object>} - Объект с результатом выхода
 */
export const logout = async () => {
    try {
        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        
        if (refreshToken) {
            logInfo('Выполняется выход пользователя и удаление токена');
            
            // Отправляем запрос на блокировку refresh токена
            const response = await fetch(`${API_URL}/logout/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getAccessToken()}`
                },
                body: JSON.stringify({ refresh_token: refreshToken }),
            });
            
            if (!response.ok) {
                logError('Проблема при удалении токена на сервере, очищаем локальные данные');
            }
        }
    } catch (error) {
        logError('Ошибка при выходе из системы', error.message);
    } finally {
        // В любом случае очищаем локальное хранилище
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem(USER_DATA_KEY);
        
        logInfo('Пользователь вышел из системы, данные сессии очищены');
        return { success: true };
    }
};

/**
 * Получает текущий access токен из localStorage.
 * @returns {string|null} - Токен доступа или null
 */
export const getAccessToken = () => {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
};

/**
 * Получает текущий refresh токен из localStorage.
 * @returns {string|null} - Токен обновления или null
 */
export const getRefreshToken = () => {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
};

/**
 * Проверяет, авторизован ли текущий пользователь.
 * @returns {boolean} - true, если пользователь авторизован
 */
export const isAuthenticated = () => {
    return !!getAccessToken();
};

/**
 * Обновляет access токен с использованием refresh токена.
 * @returns {Promise<boolean>} - true, если токен успешно обновлен
 */
export const refreshAccessToken = async () => {
    try {
        const refreshToken = getRefreshToken();
        
        if (!refreshToken) {
            logInfo('Нет refresh токена для обновления');
            return false;
        }
        
        logInfo('Попытка обновить access токен');
        
        const response = await fetch(`${API_URL}/token/refresh/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refresh: refreshToken }),
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Не удалось обновить токен');
        }
        
        // Обновляем токен в localStorage
        localStorage.setItem(ACCESS_TOKEN_KEY, data.access);
        logInfo('Access токен успешно обновлен');
        
        return true;
    } catch (error) {
        logError('Ошибка при обновлении токена', error.message);
        // При ошибке обновления очищаем данные сессии
        logout();
        return false;
    }
};

/**
 * Получает данные текущего пользователя.
 * @returns {Promise<Object|null>} - Данные пользователя или null
 */
export const fetchUserData = async () => {
    try {
        // Проверяем, есть ли у нас токен доступа
        if (!isAuthenticated()) {
            return null;
        }
        
        logInfo('Получение данных пользователя');
        
        const response = await fetch(`${API_URL}/users/me/`, {
            headers: {
                'Authorization': `Bearer ${getAccessToken()}`
            }
        });
        
        // Если токен истек, пытаемся его обновить
        if (response.status === 401) {
            const refreshed = await refreshAccessToken();
            if (refreshed) {
                return await fetchUserData();
            } else {
                return null;
            }
        }
        
        const userData = await response.json();
        
        if (!response.ok) {
            throw new Error(userData.detail || 'Не удалось получить данные пользователя');
        }
        
        // Сохраняем данные пользователя
        localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
        logInfo('Данные пользователя успешно получены');
        
        return userData;
    } catch (error) {
        logError('Ошибка при получении данных пользователя', error.message);
        return null;
    }
};

/**
 * Получает сохраненные данные пользователя из localStorage.
 * @returns {Object|null} - Данные пользователя или null
 */
export const getCurrentUser = () => {
    const userDataString = localStorage.getItem(USER_DATA_KEY);
    if (userDataString) {
        try {
            return JSON.parse(userDataString);
        } catch (error) {
            logError('Ошибка при получении данных пользователя из localStorage', error.message);
            return null;
        }
    }
    return null;
};

/**
 * Инициализирует авторизацию при загрузке приложения.
 * Проверяет наличие токенов и получает данные пользователя.
 * @returns {Promise<Object|null>} - Данные пользователя или null
 */
export const initAuth = async () => {
    try {
        if (isAuthenticated()) {
            return await fetchUserData();
        }
        return null;
    } catch (error) {
        logError('Ошибка при инициализации авторизации', error.message);
        return null;
    }
};

/**
 * Создает и возвращает заголовки с авторизацией для запросов к API.
 * @returns {Object} - Объект с заголовками
 */
export const getAuthHeaders = () => {
    const token = getAccessToken();
    if (token) {
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    }
    return {
        'Content-Type': 'application/json'
    };
};

/**
 * Обертка для выполнения авторизованных запросов к API.
 * Автоматически обрабатывает обновление токена при необходимости.
 * @param {string} url - URL для запроса
 * @param {Object} options - Опции для fetch
 * @returns {Promise<Object>} - Результат запроса
 */
export const apiRequest = async (url, options = {}) => {
    try {
        // Добавляем авторизацию, если ее не предоставили явно
        if (!options.headers || !options.headers['Authorization']) {
            options.headers = {
                ...options.headers,
                ...getAuthHeaders()
            };
        }
        
        let response = await fetch(`${API_URL}${url}`, options);
        
        // Если получаем 401, пытаемся обновить токен
        if (response.status === 401 && isAuthenticated()) {
            const refreshed = await refreshAccessToken();
            if (refreshed) {
                // Повторяем запрос с новым токеном
                options.headers = {
                    ...options.headers,
                    ...getAuthHeaders()
                };
                response = await fetch(`${API_URL}${url}`, options);
            }
        }
        
        // Проверяем тип контента перед парсингом
        const contentType = response.headers.get('content-type');
        let data;
        
        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            // Если не JSON, получаем текст (например, HTML страницу с ошибкой)
            const textData = await response.text();
            data = { detail: `Сервер вернул неожиданный тип контента: ${response.status} ${response.statusText}` };
            
            // Логируем полученный HTML для отладки
            logError(`Получен HTML вместо JSON. Status: ${response.status}`, textData.substring(0, 200));
        }
        
        if (!response.ok) {
            throw new Error(data.detail || `HTTP ${response.status}: ${response.statusText}`);
        }
        
        return { success: true, data };
    } catch (error) {
        logError('Ошибка при выполнении API запроса', error.message);
        return { success: false, error: error.message };
    }
};

// Экспортируем все функции для использования в компонентах
export default {
    register,
    login,
    logout,
    isAuthenticated,
    getCurrentUser,
    initAuth,
    apiRequest,
    getAuthHeaders
};
