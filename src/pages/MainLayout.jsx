import React from 'react';
import { Outlet } from 'react-router-dom';
import ChatList from '../components/ChatList/ChatList';
import { useChat } from '../context/ChatContext';
import { useNavigate, useParams } from 'react-router-dom';
import './MainLayout.css';

const MainLayout = () => {
  const { chats, createChat } = useChat();
  const { chatId } = useParams();
  const navigate = useNavigate();

  const handleNewChat = () => {
    const newChatId = createChat();
    navigate(`/chat/${newChatId}`);
  };

  return (
    <div className="main-layout" data-testid="main-layout">
      <ChatList 
        chats={chats} 
        activeChat={chatId} 
        onNewChat={handleNewChat} 
      />
      <Outlet />
    </div>
  );
};

export default MainLayout;
