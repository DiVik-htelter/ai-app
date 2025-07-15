import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import './Auth.css';

/**
 * Компонент формы авторизации.
 * Позволяет пользователю войти в систему.
 */
const LoginForm = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const { login, error } = useAuth();
    
    /**
     * Обработчик отправки формы.
     * @param {Event} e - Событие отправки формы
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!email || !password) {
            return;
        }
        
        setIsSubmitting(true);
        
        try {
            const success = await login(email, password);
            if (!success) {
                // При ошибке авторизации ничего не делаем, 
                // сообщение об ошибке отображается через контекст
            }
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <div className="auth-form-container">
            <h2>Вход в систему</h2>
            
            {error && (
                <div className="auth-error-message">
                    {error}
                </div>
            )}
            
            <form className="auth-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input
                        type="email"
                        id="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        placeholder="Введите ваш email"
                        disabled={isSubmitting}
                    />
                </div>
                
                <div className="form-group">
                    <label htmlFor="password">Пароль</label>
                    <input
                        type="password"
                        id="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        placeholder="Введите ваш пароль"
                        disabled={isSubmitting}
                    />
                </div>
                
                <button 
                    type="submit" 
                    className="auth-button"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? 'Вход...' : 'Войти'}
                </button>
            </form>
            
            <div className="auth-links">
                <p>
                    Нет аккаунта?{' '}
                    <Link to="/register">Зарегистрироваться</Link>
                </p>
            </div>
        </div>
    );
};

export default LoginForm;
