import React from 'react';
import './ChatMessage.css';

/**
 * Компонент для отображения отдельного сообщения в чате.
 * 
 * @param {Object} props - Свойства компонента
 * @param {Object} props.message - Объект сообщения
 * @param {string} props.message.text - Текст сообщения
 * @param {string} props.message.sender - Отправитель сообщения ('user' или 'ai')
 * @param {string} props.message.timestamp - Временная метка сообщения в формате ISO
 * @param {boolean} [props.message.isError] - Флаг, указывающий на сообщение об ошибке
 * @returns {React.ReactElement} Компонент сообщения
 */
const ChatMessage = ({ message }) => {
  const { text, sender, timestamp, isError } = message;
  const isAI = sender === 'ai';
  
  return (
    <div 
      className={`chat-message ${isAI ? 'ai' : 'user'} ${isError ? 'error' : ''}`} 
      data-testid="chat-message"
    >
      <div className="message-content">
        <div className="message-sender">
          {isAI ? (isError ? 'Ошибка' : 'ИИ') : 'Вы'}
        </div>
        <div className={`message-text ${isError ? 'error-message' : ''}`}>{text}</div>
        <div className="message-timestamp">
          {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
