export interface User {
  id?: string; // Optional for backward compatibility
  _id: string; // MongoDB ObjectId
  name: string;
  email: string;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  lastSeen?: Date;
  role?: string;
}

export interface ChatMessage {
  id: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'emoji';
  senderId: string;
  sender: User;
  chatId: string;
  timestamp: Date;
  editedAt?: Date;
  deletedAt?: Date;
  replyTo?: string;
  reactions: MessageReaction[];
  readBy: ReadReceipt[];
  attachments?: Attachment[];
  isEdited?: boolean;
  isDeleted?: boolean;
}

export interface MessageReaction {
  id: string;
  emoji: string;
  userId: string;
  user: User;
  messageId: string;
  timestamp: Date;
}

export interface ReadReceipt {
  id: string;
  userId: string;
  user: User;
  messageId: string;
  readAt: Date;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'file';
  size: number;
  mimeType: string;
}

export interface ChatRoom {
  id?: string; // Optional for backward compatibility
  _id: string; // MongoDB ObjectId
  type: 'direct' | 'group';
  name?: string;
  description?: string;
  avatar?: string;
  participants: ChatParticipant[];
  lastMessage?: ChatMessage;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string;
  isArchived?: boolean;
}

export interface ChatParticipant {
  id: string;
  userId: string;
  user: User;
  chatId: string;
  role: 'admin' | 'member';
  joinedAt: Date;
  lastReadMessageId?: string;
  isActive: boolean;
}

export interface Group extends ChatRoom {
  type: 'group';
  admins: string[];
  settings: GroupSettings;
}

export interface GroupSettings {
  allowMembersToInvite: boolean;
  allowMembersToEditGroup: boolean;
  allowMembersToDeleteMessages: boolean;
  muteNotifications: boolean;
}

export interface TypingIndicator {
  userId: string;
  user: User;
  chatId: string;
  timestamp: Date;
}

export interface ChatNotification {
  id: string;
  type: 'message' | 'mention' | 'group_invite' | 'group_removal';
  title: string;
  message: string;
  userId: string;
  chatId: string;
  messageId?: string;
  isRead: boolean;
  createdAt: Date;
}

export interface SearchResult {
  messages: ChatMessage[];
  users: User[];
  groups: Group[];
  total: number;
}

export interface ChatFilters {
  type?: 'direct' | 'group';
  search?: string;
  unreadOnly?: boolean;
  archived?: boolean;
}

export type TabType = 'chats' | 'direct' | 'groups' | 'contacts';

// Socket.IO event types
export interface SocketEvents {
  // Connection
  connect: () => void;
  disconnect: () => void;
  
  // Authentication
  authenticate: (token: string) => void;
  authenticated: (user: User) => void;
  
  // Messages
  send_message: (data: { chatId: string; content: string; type: string; replyTo?: string; attachments?: Attachment[] }) => void;
  message_received: (message: ChatMessage) => void;
  message_edited: (message: ChatMessage) => void;
  message_deleted: (data: { messageId: string; chatId: string }) => void;
  
  // Typing
  start_typing: (data: { chatId: string }) => void;
  stop_typing: (data: { chatId: string }) => void;
  typing: (data: TypingIndicator) => void;
  
  // Read receipts
  mark_as_read: (data: { messageId: string; chatId: string }) => void;
  message_read: (data: { messageId: string; userId: string; chatId: string }) => void;
  
  // Reactions
  add_reaction: (data: { messageId: string; emoji: string }) => void;
  remove_reaction: (data: { messageId: string; emoji: string }) => void;
  reaction_added: (reaction: MessageReaction) => void;
  reaction_removed: (data: { messageId: string; emoji: string; userId: string }) => void;
  
  // Presence
  user_online: (user: User) => void;
  user_offline: (user: User) => void;
  user_away: (user: User) => void;
  
  // Groups
  create_group: (data: { name: string; description?: string; participants: string[] }) => void;
  group_created: (group: Group) => void;
  join_group: (data: { groupId: string }) => void;
  leave_group: (data: { groupId: string }) => void;
  group_updated: (group: Group) => void;
  
  // Notifications
  notification: (notification: ChatNotification) => void;
  
  // Error handling
  error: (error: { message: string; code?: string }) => void;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Form types
export interface LoginForm {
  email: string;
  password: string;
}

export interface SignupForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface CreateGroupForm {
  name: string;
  description?: string;
  participants: string[];
}

export interface EditMessageForm {
  content: string;
}

export interface ForwardMessageForm {
  messageId: string;
  recipients: string[];
}
