import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ChatMessages from '../ChatMessages/ChatMessages';
import ChatInput from '../ChatInput/ChatInput';
import ModelSelector from '../ModelSelector/ModelSelector';
import { useChat } from '../../context/ChatContext';
import './ChatInterface.css';

const ChatInterface = () => {
  // Получаем все необходимые функции и состояния из контекста
  const { 
    chats, 
    createChat, 
    updateChat, 
    selectedModel, 
    setSelectedModel, 
    sendMessageToOllama 
  } = useChat();
  const { chatId } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  
  // Найти текущий чат по ID или создать новый, если ID не существует
  const currentChat = chats.find(chat => chat.id === chatId) || null;
  
  // Если chatId указан, но такого чата нет, перенаправляем на главную
  useEffect(() => {
    if (chatId && !currentChat) {
      navigate('/');
    }
  }, [chatId, currentChat, navigate]);

  // Обработка отправки сообщения
  const handleSendMessage = async (text) => {
    // Если нет активного чата, создаем новый
    if (!currentChat) {
      const newChatId = await createChat();
      navigate(`/chat/${newChatId}`);
      return;
    }
    
    // Устанавливаем состояние загрузки
    setIsLoading(true);
    
    try {
      // Отправляем сообщение в Ollama и получаем ответ
      await sendMessageToOllama(chatId, text);
    } catch (error) {
      console.error('Ошибка при отправке сообщения:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Обработчик изменения модели
  const handleModelChange = (model) => {
    setSelectedModel(model);
  };
  
  return (
    <div className="chat-interface" data-testid="chat-interface">
      {currentChat ? (
        <>
          <div className="chat-header">
            <h2>{currentChat.title || 'Новый чат'}</h2>
            <ModelSelector 
              selectedModel={selectedModel} 
              onModelChange={handleModelChange} 
            />
          </div>
          <ChatMessages messages={currentChat.messages} />
        </>
      ) : (
        <div className="welcome-screen">
          <h1>Добро пожаловать в ИИ Чат</h1>
          <p>Начните новый разговор или выберите существующий чат из списка</p>
          <div className="welcome-model-selector">
            <p>Выберите модель ИИ для общения:</p>
            <ModelSelector 
              selectedModel={selectedModel} 
              onModelChange={handleModelChange} 
            />
          </div>
        </div>
      )}
      <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
    </div>
  );
};

export default ChatInterface;
