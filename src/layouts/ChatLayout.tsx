import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { NotificationsPanel } from '@/components/chat/NotificationsPanel';
import { useAuth } from '@/contexts/AuthContext';

interface ChatLayoutProps {
  children?: React.ReactNode;
}

export const ChatLayout: React.FC<ChatLayoutProps> = ({ children }) => {
  const { user } = useAuth();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const Captitalise=(name:string)=>{
    return name?.charAt(0).toUpperCase() + name?.slice(1);
  }
  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* Left Sidebar - Chat Navigation */}
      <motion.div
        initial={{ x: -300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col"
      >
        <ChatSidebar onChatSelect={setSelectedChatId} />
      </motion.div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Header */}
        <motion.header
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4"
        >
          <div className="flex items-center justify-end">
            

            <div className="flex items-center space-x-4">
             

          
              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    { Captitalise(user?.name)|| 'User'}
                  </p>
                 
                </div>
                <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.header>

        {/* Chat Content */}
        <div className="flex-1 flex">
          {/* Chat Window */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="flex-1 flex flex-col"
          >
            <ChatWindow chatId={selectedChatId} />
          </motion.div>

          {/* Right Sidebar - Notifications */}
          <motion.div
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.3 }}
            className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700"
          >
            <NotificationsPanel />
          </motion.div>
        </div>
      </div>
    </div>
  );
};
