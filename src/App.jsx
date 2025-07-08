/**
 * @fileoverview Корневой компонент приложения, определяющий основную структуру маршрутизации
 * и обертывающий приложение в необходимые провайдеры.
 */

import React from 'react';
// Импорт компонентов маршрутизации из react-router-dom
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// Импорт компонентов страниц
import MainLayout from './pages/MainLayout';
import ChatPage from './pages/ChatPage';
// Импорт провайдера контекста для управления состоянием чатов
import { ChatProvider } from './context/ChatContext';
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
    // ChatProvider обеспечивает доступ к состоянию чатов во всех дочерних компонентах
    <ChatProvider>
      {/* Router обеспечивает функциональность маршрутизации */}
      <Router>
        <Routes>
          {/* Основной маршрут с макетом приложения */}
          <Route path="/" element={<MainLayout />}>
            {/* Индексный маршрут (главная страница) */}
            <Route index element={<ChatPage />} />
            {/* Маршрут для конкретного чата с параметром chatId */}
            <Route path="chat/:chatId" element={<ChatPage />} />
          </Route>
          {/* Перенаправление на главную страницу для несуществующих маршрутов */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </ChatProvider>
  );
}

export default App;
