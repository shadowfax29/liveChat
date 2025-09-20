import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { Bell, Users, UserPlus, UserMinus, AtSign } from 'lucide-react';
import { ChatNotification, User } from '@/types/chat';
import { useSocket } from '@/contexts/SocketContext';
import { notificationAPI, userAPI, chatAPI } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

export const NotificationsPanel: React.FC = () => {
  const { user } = useAuth();
  const { notifications: socketNotifications } = useSocket();
  const [activeTab, setActiveTab] = useState<'notifications' | 'suggestions'>('notifications');
  const [notifications, setNotifications] = useState<ChatNotification[]>([]);
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const loadingRef = useRef(false);

  // Load user suggestions only once when component mounts
  useEffect(() => {
    const loadSuggestions = async () => {
      if (!user || loadingRef.current) return;

      try {
        loadingRef.current = true;
        setLoading(true);
        console.log('Loading user suggestions for notifications panel');
        const userSuggestions = await userAPI.getUserSuggestions(10);
        setSuggestions(userSuggestions);
      } catch (err) {
        console.error('Error loading suggestions:', err);
      } finally {
        setLoading(false);
        loadingRef.current = false;
      }
    };

    loadSuggestions();
  }, [user?.id]); // Only depend on user ID, not the entire user object

  // Update notifications when socket notifications change
  useEffect(() => {
    setNotifications(socketNotifications);
  }, [socketNotifications]);

  const handleStartChat = async (userId: string) => {
    try {
      await chatAPI.createDirectChat(userId);
    } catch (err) {
      console.error('Error creating chat:', err);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'mention':
        return <AtSign className="w-4 h-4" />;
      case 'group_invite':
        return <UserPlus className="w-4 h-4" />;
      case 'group_removal':
        return <UserMinus className="w-4 h-4" />;
      case 'message':
        return <Bell className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'mention':
        return 'text-blue-600 dark:text-blue-400';
      case 'group_invite':
        return 'text-green-600 dark:text-green-400';
      case 'group_removal':
        return 'text-red-600 dark:text-red-400';
      case 'message':
        return 'text-purple-600 dark:text-purple-400';
      default:
        return 'text-gray-600 dark:text-gray-400';
    }
  };

  const renderNotification = (notification: ChatNotification) => (
    <motion.div
      key={notification.id}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`p-4 border-b border-gray-100 dark:border-gray-700 ${
        !notification.isRead ? 'bg-blue-50 dark:bg-blue-900/20' : ''
      }`}
    >
      <div className="flex items-start space-x-3">
        <div className={`p-2 rounded-full bg-gray-100 dark:bg-gray-700 ${getNotificationColor(notification.type)}`}>
          {getNotificationIcon(notification.type)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">
              {notification.title}
            </h4>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {formatDistanceToNow(notification.createdAt, { addSuffix: true })}
            </span>
          </div>
          
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {notification.message}
          </p>
          
          {!notification.isRead && (
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
          )}
        </div>
      </div>
    </motion.div>
  );

  const renderSuggestion = (suggestion: User) => (
    <motion.div
      key={suggestion.id}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="p-4 border-b border-gray-100 dark:border-gray-700"
    >
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
          <span className="text-white text-sm font-medium">
            {suggestion.name.charAt(0)}
          </span>
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900 dark:text-white">
            {suggestion.name}
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {suggestion.email}
          </p>
        </div>
        
        <button 
          onClick={() => handleStartChat(suggestion.id)}
          className="px-3 py-1 text-xs bg-purple-500 hover:bg-purple-600 text-white rounded-full transition-colors"
        >
          Chat
        </button>
      </div>
    </motion.div>
  );

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2 mb-4">
          <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Notifications
          </h2>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1">
          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'notifications'
                ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            Notifications
          </button>
          <button
            onClick={() => setActiveTab('suggestions')}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'suggestions'
                ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            Suggestions
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
          </div>
        ) : activeTab === 'notifications' ? (
          <div>
            {notifications.length > 0 ? (
              notifications.map(renderNotification)
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                  <Bell className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No notifications
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  You're all caught up!
                </p>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="p-4">
              <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-4">
                People you may know
              </h3>
            </div>
            {suggestions.length > 0 ? (
              suggestions.map(renderSuggestion)
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                  <Users className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No suggestions
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  We'll show you people to connect with here
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
