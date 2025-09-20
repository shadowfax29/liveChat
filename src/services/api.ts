import { User, ChatRoom, ChatMessage, ChatNotification } from '@/types/chat';

const API_BASE_URL = '/api';

// Helper function to get auth token
const getAuthToken = () => localStorage.getItem('auth_token');

// Simple cache to prevent duplicate API calls
const apiCache = new Map<string, { data: any; timestamp: number }>();
const pendingRequests = new Map<string, Promise<any>>();
const CACHE_DURATION = 30000; // 30 seconds

const getCachedData = (key: string) => {
  const cached = apiCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  return null;
};

const setCachedData = (key: string, data: any) => {
  apiCache.set(key, { data, timestamp: Date.now() });
};

const getPendingRequest = (key: string) => {
  return pendingRequests.get(key);
};

const setPendingRequest = (key: string, promise: Promise<any>) => {
  pendingRequests.set(key, promise);
  promise.finally(() => {
    pendingRequests.delete(key);
  });
  return promise;
};

// Helper function to make authenticated requests
const makeRequest = async (url: string, options: RequestInit = {}) => {
  const token = getAuthToken();
  
  const config: RequestInit = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  const response = await fetch(`${API_BASE_URL}${url}`, config);
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return response.json();
};

// User API
export const userAPI = {
  // Search users
  searchUsers: async (query: string, limit = 20): Promise<User[]> => {
    const cacheKey = `user_search_${query}_${limit}`;
    const cached = getCachedData(cacheKey);
    if (cached) {
      return cached;
    }

    const response = await makeRequest(`/user/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    setCachedData(cacheKey, response.data);
    return response.data;
  },

  // Get online users
  getOnlineUsers: async (): Promise<User[]> => {
    const response = await makeRequest('/user/online');
    return response.data;
  },

  // Get user by ID
  getUserById: async (userId: string): Promise<User> => {
    const response = await makeRequest(`/user/${userId}`);
    return response.data;
  },

  // Get user suggestions
  getUserSuggestions: async (limit = 10, forceRefresh = false): Promise<User[]> => {
    const cacheKey = `user_suggestions_${limit}`;
    
    if (!forceRefresh) {
      const cached = getCachedData(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const response = await makeRequest(`/user/suggestions?limit=${limit}`);
    setCachedData(cacheKey, response.data);
    return response.data;
  },

  // Update user status
  updateStatus: async (status: 'online' | 'offline' | 'away'): Promise<User> => {
    const response = await makeRequest('/user/status', {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    return response.data;
  },

  // Block user
  blockUser: async (userId: string): Promise<void> => {
    await makeRequest(`/user/${userId}/block`, {
      method: 'POST',
    });
  },

  // Unblock user
  unblockUser: async (userId: string): Promise<void> => {
    await makeRequest(`/user/${userId}/block`, {
      method: 'DELETE',
    });
  },

  // Get blocked users
  getBlockedUsers: async (): Promise<User[]> => {
    const response = await makeRequest('/user/blocked/list');
    return response.data;
  },
};

// Chat API
export const chatAPI = {
  // Get user's chats
  getChats: async (type?: 'direct' | 'group', page = 1, limit = 20): Promise<ChatRoom[]> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(type && { type }),
    });
    
    const response = await makeRequest(`/chat?${params}`);
    return response.data;
  },

  // Get specific chat
  getChat: async (chatId: string): Promise<ChatRoom> => {
    const response = await makeRequest(`/chat/${chatId}`);
    return response.data;
  },

  // Create direct chat
  createDirectChat: async (userId: string): Promise<ChatRoom> => {
    const response = await makeRequest('/chat/direct', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    
    // Clear chat cache after creating new chat
    apiCache.clear();
    
    return response.data;
  },

  // Create group chat
  createGroupChat: async (name: string, description: string, participants: string[]): Promise<ChatRoom> => {
    const response = await makeRequest('/chat/group', {
      method: 'POST',
      body: JSON.stringify({ name, description, participants }),
    });
    return response.data;
  },

  // Update group settings
  updateGroupSettings: async (chatId: string, updates: { name?: string; description?: string; settings?: any }): Promise<ChatRoom> => {
    const response = await makeRequest(`/chat/${chatId}/settings`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return response.data;
  },

  // Add participant to group
  addParticipant: async (chatId: string, userId: string): Promise<ChatRoom> => {
    const response = await makeRequest(`/chat/${chatId}/participants`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    return response.data;
  },

  // Remove participant from group
  removeParticipant: async (chatId: string, userId: string): Promise<ChatRoom> => {
    const response = await makeRequest(`/chat/${chatId}/participants/${userId}`, {
      method: 'DELETE',
    });
    return response.data;
  },

  // Leave group
  leaveGroup: async (chatId: string): Promise<void> => {
    await makeRequest(`/chat/${chatId}/leave`, {
      method: 'POST',
    });
  },

  // Archive chat
  archiveChat: async (chatId: string): Promise<void> => {
    await makeRequest(`/chat/${chatId}/archive`, {
      method: 'POST',
    });
  },

  // Unarchive chat
  unarchiveChat: async (chatId: string): Promise<void> => {
    await makeRequest(`/chat/${chatId}/unarchive`, {
      method: 'POST',
    });
  },
};

// Message API
export const messageAPI = {
  // Get messages for a chat
  getMessages: async (chatId: string, page = 1, limit = 50): Promise<ChatMessage[]> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    
    const response = await makeRequest(`/messages/chat/${chatId}?${params}`);
    return response.data;
  },

  // Search messages
  searchMessages: async (query: string, chatId?: string): Promise<ChatMessage[]> => {
    const params = new URLSearchParams({
      q: query,
      ...(chatId && { chatId }),
    });
    
    const response = await makeRequest(`/messages/search?${params}`);
    return response.data;
  },

  // Mark message as read
  markAsRead: async (messageId: string): Promise<void> => {
    await makeRequest(`/messages/${messageId}/read`, {
      method: 'PUT',
    });
  },

  // Add reaction to message
  addReaction: async (messageId: string, emoji: string): Promise<any> => {
    const response = await makeRequest(`/messages/${messageId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
    return response.data;
  },

  // Send message (store in database)
  sendMessage: async (chatId: string, content: string, type: string = 'text', replyTo?: string, attachments?: any[]): Promise<ChatMessage> => {
    const response = await makeRequest('/messages', {
      method: 'POST',
      body: JSON.stringify({
        chatId,
        content,
        type,
        replyTo,
        attachments,
      }),
    });
    return response.data;
  },

  // Delete message
  deleteMessage: async (messageId: string): Promise<void> => {
    await makeRequest(`/messages/${messageId}`, {
      method: 'DELETE',
    });
  },

  // Edit message
  editMessage: async (messageId: string, content: string): Promise<ChatMessage> => {
    const response = await makeRequest(`/messages/${messageId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
    return response.data;
  },
};

// Notification API
export const notificationAPI = {
  // Get notifications
  getNotifications: async (page = 1, limit = 20): Promise<ChatNotification[]> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    
    const response = await makeRequest(`/notifications?${params}`);
    return response.data;
  },

  // Mark notification as read
  markAsRead: async (notificationId: string): Promise<void> => {
    await makeRequest(`/notifications/${notificationId}/read`, {
      method: 'PUT',
    });
  },

  // Mark all notifications as read
  markAllAsRead: async (): Promise<void> => {
    await makeRequest('/notifications/read-all', {
      method: 'PUT',
    });
  },
};