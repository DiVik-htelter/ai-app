import React, { useRef, useEffect } from 'react';
import ChatMessage from '../ChatMessage/ChatMessage';
import './ChatMessages.css';

const ChatMessages = ({ messages }) => {
  const messagesEndRef = useRef(null);

  // Автоматическая прокрутка вниз при добавлении новых сообщений
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="chat-messages" data-testid="chat-messages">
      {messages.length === 0 ? (
        <div className="empty-chat">
          <p>Начните новый разговор с ИИ</p>
        </div>
      ) : (
        messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatMessages;
