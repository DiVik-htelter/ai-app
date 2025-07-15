import React, { createContext, useState, useEffect, useContext } from 'react';
import { initAuth, login, logout, register, isAuthenticated, getCurrentUser } from '../services/authService';
import { logInfo, logError } from '../services/logService';

// Создаем контекст авторизации
const AuthContext = createContext();

/**
 * Провайдер контекста авторизации.
 * Управляет состоянием авторизации пользователя и предоставляет методы для работы с ним.
 */
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Инициализация авторизации при загрузке приложения
    useEffect(() => {
        const initialize = async () => {
            try {
                const userData = await initAuth();
                if (userData) {
                    setUser(userData);
                    logInfo('Пользователь авторизован при инициализации', userData.email);
                } else {
                    logInfo('Пользователь не авторизован при инициализации');
                }
            } catch (err) {
                logError('Ошибка при инициализации авторизации', err.message);
                setError('Ошибка при инициализации авторизации');
            } finally {
                setLoading(false);
            }
        };
        
        initialize();
    }, []);
    
    /**
     * Выполняет вход пользователя
     * @param {string} email - Email пользователя
     * @param {string} password - Пароль пользователя
     * @returns {Promise<boolean>} - Результат операции
     */
    const handleLogin = async (email, password) => {
        setLoading(true);
        setError(null);
        
        try {
            const result = await login(email, password);
            
            if (result.success && result.user) {
                setUser(result.user);
                logInfo('Пользователь успешно авторизован через контекст', email);
                return true;
            } else {
                setError(result.error || 'Ошибка входа');
                return false;
            }
        } catch (err) {
            const errorMessage = err.message || 'Произошла ошибка при входе';
            logError('Ошибка в контексте авторизации при входе', errorMessage);
            setError(errorMessage);
            return false;
        } finally {
            setLoading(false);
        }
    };
    
    /**
     * Регистрирует нового пользователя
     * @param {Object} userData - Данные нового пользователя
     * @returns {Promise<boolean>} - Результат операции
     */
    const handleRegister = async (userData) => {
        setLoading(true);
        setError(null);
        
        try {
            const result = await register(userData);
            
            if (result.success) {
                logInfo('Пользователь успешно зарегистрирован через контекст', userData.email);
                // После успешной регистрации выполняем вход
                return await handleLogin(userData.email, userData.password);
            } else {
                setError(result.error || 'Ошибка регистрации');
                return false;
            }
        } catch (err) {
            const errorMessage = err.message || 'Произошла ошибка при регистрации';
            logError('Ошибка в контексте авторизации при регистрации', errorMessage);
            setError(errorMessage);
            return false;
        } finally {
            setLoading(false);
        }
    };
    
    /**
     * Выполняет выход пользователя
     * @returns {Promise<void>}
     */
    const handleLogout = async () => {
        setLoading(true);
        
        try {
            await logout();
            setUser(null);
            logInfo('Пользователь вышел из системы через контекст');
        } catch (err) {
            logError('Ошибка при выходе из системы', err.message);
        } finally {
            setLoading(false);
        }
    };
    
    // Проверяет, авторизован ли пользователь
    const checkAuth = () => {
        return !!user && isAuthenticated();
    };
    
    // Значение контекста, доступное потребителям
    const contextValue = {
        user,
        loading,
        error,
        isAuthenticated: checkAuth,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
        getCurrentUser: () => user || getCurrentUser()
    };
    
    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
};

/**
 * Хук для использования контекста авторизации
 * @returns {Object} Объект контекста авторизации
 */
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth должен использоваться внутри AuthProvider');
    }
    return context;
};

export default AuthContext;
