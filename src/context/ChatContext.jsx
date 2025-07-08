/**
 * @fileoverview Модуль контекста для управления состоянием чатов в приложении.
 * 
 * Этот модуль предоставляет глобальное состояние для хранения и управления чатами,
 * включая их создание, обновление и удаление. Также обеспечивает персистентность
 * данных через localStorage и интеграцию с локальным Ollama API.
 */

import React, { createContext, useState, useContext, useEffect } from 'react';
import { generateResponse } from '../services/ollamaService';

/**
 * Контекст для хранения и управления состоянием чатов.
 * 
 * @type {React.Context}
 */
const ChatContext = createContext();

/**
 * Пользовательский хук для доступа к контексту чатов.
 * 
 * Позволяет компонентам получать доступ к состоянию чатов и методам для их управления
 * без необходимости использовать Consumer или Context.Consumer.
 * 
 * @returns {Object} Объект с состоянием чатов и методами для их управления
 * @example
 * // В компоненте:
 * const { chats, createChat, updateChat, deleteChat } = useChat();
 */
export const useChat = () => useContext(ChatContext);

/**
 * Провайдер контекста чатов.
 * 
 * Компонент, который предоставляет доступ к состоянию чатов всем дочерним компонентам.
 * Реализует загрузку чатов из localStorage при инициализации и сохранение при изменении.
 * Также обеспечивает интеграцию с локальным Ollama API для генерации ответов ИИ.
 * 
 * @param {Object} props - Свойства компонента
 * @param {React.ReactNode} props.children - Дочерние компоненты
 * @returns {React.ReactElement} Провайдер контекста с дочерними компонентами
 */
export const ChatProvider = ({ children }) => {
  /**
   * Состояние для хранения всех чатов.
   * 
   * @type {[Array, Function]} Массив чатов и функция для его обновления
   */
  const [chats, setChats] = useState([]);
  
  /**
   * Состояние для хранения выбранной модели ИИ.
   * 
   * @type {[string, Function]} Название модели и функция для его обновления
   */
  const [selectedModel, setSelectedModel] = useState('llama2');
  
  /**
   * Эффект для загрузки чатов из localStorage при инициализации компонента.
   * Выполняется только один раз при монтировании компонента.
   */
  useEffect(() => {
    const savedChats = localStorage.getItem('chats');
    if (savedChats) {
      try {
        setChats(JSON.parse(savedChats));
      } catch (error) {
        console.error('Ошибка при загрузке чатов:', error);
      }
    }
  }, []);
  
  /**
   * Эффект для сохранения чатов в localStorage при изменении состояния.
   * Выполняется каждый раз при изменении массива чатов.
   */
  useEffect(() => {
    localStorage.setItem('chats', JSON.stringify(chats));
  }, [chats]);
  
  /**
   * Создает новый чат и добавляет его в начало списка чатов.
   * 
   * @returns {string} Идентификатор созданного чата
   */
  const createChat = () => {
    const newChat = {
      id: Date.now().toString(), // Уникальный идентификатор на основе текущего времени
      title: '', // Изначально пустой заголовок
      messages: [], // Пустой массив сообщений
      createdAt: new Date().toISOString() // Дата и время создания
    };
    
    // Добавляем новый чат в начало массива
    setChats(prevChats => [newChat, ...prevChats]);
    return newChat.id;
  };
  
  /**
   * Обновляет существующий чат по его идентификатору.
   * 
   * @param {string} chatId - Идентификатор чата для обновления
   * @param {Object} updates - Объект с обновляемыми полями
   */
  const updateChat = (chatId, updates) => {
    setChats(prevChats =>
      prevChats.map(chat =>
        chat.id === chatId ? { ...chat, ...updates } : chat
      )
    );
  };
  
  /**
   * Удаляет чат по его идентификатору.
   * 
   * @param {string} chatId - Идентификатор чата для удаления
   */
  const deleteChat = (chatId) => {
    setChats(prevChats => prevChats.filter(chat => chat.id !== chatId));
  };
  
  /**
   * Отправляет сообщение пользователя и получает ответ от ИИ через Ollama API.
   * 
   * @param {string} chatId - Идентификатор чата
   * @param {string} message - Текст сообщения пользователя
   * @returns {Promise<void>}
   */
  const sendMessageToOllama = async (chatId, message) => {
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;
    
    // Добавляем сообщение пользователя
    const userMessage = {
      id: Date.now().toString(),
      text: message,
      sender: 'user',
      timestamp: new Date().toISOString()
    };
    
    const updatedMessages = [...chat.messages, userMessage];
    
    // Обновляем чат с сообщением пользователя
    updateChat(chatId, { 
      messages: updatedMessages,
      title: chat.title || message.substring(0, 20) + '...'
    });
    
    try {
      // Получаем ответ от Ollama API
      const aiResponseText = await generateResponse(
        message, 
        chat.messages, // Передаем историю сообщений для контекста
        selectedModel // Используем выбранную модель
      );
      
      // Создаем объект сообщения от ИИ
      const aiMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponseText,
        sender: 'ai',
        timestamp: new Date().toISOString()
      };
      
      // Обновляем чат с ответом ИИ
      updateChat(chatId, { 
        messages: [...updatedMessages, aiMessage]
      });
      
      return aiMessage;
    } catch (error) {
      console.error('Ошибка при получении ответа от Ollama:', error);
      
      // Добавляем сообщение об ошибке
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        text: 'Извините, произошла ошибка при получении ответа. Убедитесь, что Ollama запущена и доступна.',
        sender: 'ai',
        timestamp: new Date().toISOString(),
        isError: true
      };
      
      updateChat(chatId, { 
        messages: [...updatedMessages, errorMessage]
      });
      
      return errorMessage;
    }
  };
  
  /**
   * Объект со значениями и методами, предоставляемыми через контекст.
   * 
   * @type {Object}
   * @property {Array} chats - Массив всех чатов
   * @property {Function} createChat - Функция для создания нового чата
   * @property {Function} updateChat - Функция для обновления существующего чата
   * @property {Function} deleteChat - Функция для удаления чата
   * @property {string} selectedModel - Текущая выбранная модель ИИ
   * @property {Function} setSelectedModel - Функция для изменения выбранной модели
   * @property {Function} sendMessageToOllama - Функция для отправки сообщения в Ollama
   */
  const value = {
    chats,
    createChat,
    updateChat,
    deleteChat,
    selectedModel,
    setSelectedModel,
    sendMessageToOllama
  };
  
  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
