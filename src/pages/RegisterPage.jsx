import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import RegisterForm from '../components/auth/RegisterForm';
import { useAuth } from '../contexts/AuthContext';
import './AuthPages.css';

/**
 * Страница регистрации.
 * Отображает форму регистрации и перенаправляет на главную при успешной авторизации.
 */
const RegisterPage = () => {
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
                <p>Создайте аккаунт для сохранения истории чатов</p>
            </div>
            <RegisterForm />
        </div>
    );
};

export default RegisterPage;
