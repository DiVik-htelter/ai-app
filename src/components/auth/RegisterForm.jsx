import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import './Auth.css';

/**
 * Компонент формы регистрации.
 * Позволяет пользователю создать новый аккаунт.
 */
const RegisterForm = () => {
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        first_name: '',
        last_name: '',
        password: '',
        password2: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const { register, error } = useAuth();
    
    /**
     * Обновление состояния формы при изменении полей.
     * @param {Event} e - Событие изменения поля
     */
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };
    
    /**
     * Обработчик отправки формы.
     * @param {Event} e - Событие отправки формы
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Валидация паролей на стороне клиента
        if (formData.password !== formData.password2) {
            return;
        }
        
        setIsSubmitting(true);
        
        try {
            await register(formData);
            // При успешной регистрации произойдет автоматический редирект через контекст
        } finally {
            setIsSubmitting(false);
        }
    };
    
    // Проверка валидности формы
    const isFormValid = () => {
        return (
            formData.email &&
            formData.username &&
            formData.password &&
            formData.password2 &&
            formData.password === formData.password2 &&
            formData.password.length >= 8
        );
    };
    
    return (
        <div className="auth-form-container">
            <h2>Регистрация</h2>
            
            {error && (
                <div className="auth-error-message">
                    {error}
                </div>
            )}
            
            <form className="auth-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="email">Email*</label>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder="Введите ваш email"
                        disabled={isSubmitting}
                    />
                </div>
                
                <div className="form-group">
                    <label htmlFor="username">Имя пользователя*</label>
                    <input
                        type="text"
                        id="username"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        required
                        placeholder="Введите имя пользователя"
                        disabled={isSubmitting}
                    />
                </div>
                
                <div className="form-row">
                    <div className="form-group half">
                        <label htmlFor="first_name">Имя</label>
                        <input
                            type="text"
                            id="first_name"
                            name="first_name"
                            value={formData.first_name}
                            onChange={handleChange}
                            placeholder="Имя"
                            disabled={isSubmitting}
                        />
                    </div>
                    <div className="form-group half">
                        <label htmlFor="last_name">Фамилия</label>
                        <input
                            type="text"
                            id="last_name"
                            name="last_name"
                            value={formData.last_name}
                            onChange={handleChange}
                            placeholder="Фамилия"
                            disabled={isSubmitting}
                        />
                    </div>
                </div>
                
                <div className="form-group">
                    <label htmlFor="password">Пароль*</label>
                    <input
                        type="password"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        placeholder="Минимум 8 символов"
                        disabled={isSubmitting}
                    />
                </div>
                
                <div className="form-group">
                    <label htmlFor="password2">Подтверждение пароля*</label>
                    <input
                        type="password"
                        id="password2"
                        name="password2"
                        value={formData.password2}
                        onChange={handleChange}
                        required
                        placeholder="Повторите пароль"
                        disabled={isSubmitting}
                        className={formData.password2 && formData.password !== formData.password2 ? 'input-error' : ''}
                    />
                    {formData.password2 && formData.password !== formData.password2 && (
                        <div className="input-error-message">
                            Пароли не совпадают
                        </div>
                    )}
                </div>
                
                <button 
                    type="submit" 
                    className="auth-button"
                    disabled={isSubmitting || !isFormValid()}
                >
                    {isSubmitting ? 'Регистрация...' : 'Зарегистрироваться'}
                </button>
            </form>
            
            <div className="auth-links">
                <p>
                    Уже есть аккаунт?{' '}
                    <Link to="/login">Войти</Link>
                </p>
            </div>
        </div>
    );
};

export default RegisterForm;
