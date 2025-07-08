import React from 'react';
import { Link } from 'react-router-dom';
import './ChatList.css';

const ChatList = ({ chats, activeChat, onNewChat }) => {
  return (
    <div className="chat-list">
      <button 
        className="new-chat-button" 
        onClick={onNewChat}
        data-testid="new-chat-button"
      >
        Новый чат
      </button>
      
      <div className="chats">
        {chats.length > 0 ? (
          chats.map((chat) => (
            <Link
              to={`/chat/${chat.id}`}
              key={chat.id}
              className={`chat-item ${chat.id === activeChat ? 'active' : ''}`}
              data-testid={`chat-item-${chat.id}`}
            >
              <div className="chat-title">{chat.title || 'Новый чат'}</div>
              <div className="chat-preview">
                {chat.messages.length > 0
                  ? chat.messages[chat.messages.length - 1].text.substring(0, 30) + 
                    (chat.messages[chat.messages.length - 1].text.length > 30 ? '...' : '')
                  : 'Нет сообщений'}
              </div>
            </Link>
          ))
        ) : (
          <div className="no-chats">Нет активных чатов</div>
        )}
      </div>
    </div>
  );
};

export default ChatList;
