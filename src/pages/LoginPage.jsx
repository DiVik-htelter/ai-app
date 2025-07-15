import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginForm from '../components/auth/LoginForm';
import { useAuth } from '../contexts/AuthContext';
import './AuthPages.css';

/**
 * Страница входа в систему.
 * Отображает форму входа и перенаправляет на главную страницу при успешной авторизации.
 */
const LoginPage = () => {
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();
    
    // Если пользователь уже авторизован, перенаправляем на главную
    useEffect(() => {
        if (isAuthenticated()) {
            navigate('/');
        }
    }, [isAuthenticated, navigate]);
    
    return (
        <div className="auth-page-container">
            <div className="auth-page-logo">
                <h1>AI Chat</h1>
                <p>Интеллектуальный ассистент для ваших задач</p>
            </div>
            <LoginForm />
        </div>
    );
};

export default LoginPage;
