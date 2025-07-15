import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Компонент защищенного маршрута.
 * Проверяет авторизацию пользователя и перенаправляет на страницу входа при необходимости.
 * 
 * @param {Object} props - Свойства компонента
 * @param {React.ReactNode} props.children - Дочерние компоненты
 * @returns {React.ReactNode} Защищенный маршрут или редирект на страницу входа
 */
const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();
    
    // Показываем загрузку, пока проверяется состояние аутентификации
    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Проверка аутентификации...</p>
            </div>
        );
    }
    
    // Если пользователь не авторизован, перенаправляем на страницу входа
    // с сохранением адреса, куда пользователь изначально хотел попасть
    if (!isAuthenticated()) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }
    
    // Если авторизован, показываем запрошенную страницу
    return children;
};

export default ProtectedRoute;
