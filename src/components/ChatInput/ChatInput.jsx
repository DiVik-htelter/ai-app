import React, { useState } from 'react';
import './ChatInput.css';

const ChatInput = ({ onSendMessage, isLoading }) => {
  const [message, setMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      onSendMessage(message);
      setMessage('');
    }
  };

  return (
    <form className="chat-input" onSubmit={handleSubmit}>
      <input
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Введите сообщение..."
        disabled={isLoading}
        data-testid="message-input"
      />
      <button 
        type="submit" 
        disabled={!message.trim() || isLoading}
        data-testid="send-button"
      >
        {isLoading ? 'Отправка...' : 'Отправить'}
      </button>
    </form>
  );
};

export default ChatInput;
