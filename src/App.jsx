/**
 * @fileoverview Корневой компонент приложения, определяющий основную структуру маршрутизации
 * и обертывающий приложение в необходимые провайдеры авторизации и чатов.
 */

import React from 'react';
// Импорт компонентов маршрутизации из react-router-dom
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// Импорт компонентов страниц
import MainLayout from './pages/MainLayout';
import ChatPage from './pages/ChatPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
// Импорт провайдера контекста для управления состоянием чатов
import { ChatProvider } from './context/ChatContext';
// Импорт провайдера авторизации
import { AuthProvider } from './contexts/AuthContext';
// Импорт компонента защищенного маршрута
import ProtectedRoute from './components/auth/ProtectedRoute';
// Импорт глобальных стилей
import './App.css';

/**
 * Корневой компонент приложения.
 * 
 * Определяет структуру маршрутизации и оборачивает приложение в ChatProvider
 * для обеспечения доступа к состоянию чатов во всех компонентах.
 * 
 * @returns {React.ReactElement} Корневой элемент приложения
 */
function App() {
  return (
    // AuthProvider оборачивает все приложение для проверки авторизации
    <AuthProvider>
      {/* ChatProvider обеспечивает доступ к состоянию чатов во всех дочерних компонентах */}
      <ChatProvider>
        {/* Router обеспечивает функциональность маршрутизации */}
        <Router>
          <Routes>
            {/* Публичные маршруты для авторизации */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            
            {/* Защищенные маршруты - требуют авторизации */}
            <Route path="/" element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }>
              {/* Индексный маршрут (главная страница) */}
              <Route index element={<ChatPage />} />
              {/* Маршрут для конкретного чата с параметром chatId */}
              <Route path="chat/:chatId" element={<ChatPage />} />
            </Route>
            
            {/* Перенаправление на страницу логина для несуществующих маршрутов */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Router>
      </ChatProvider>
    </AuthProvider>
  );
}

export default App;
