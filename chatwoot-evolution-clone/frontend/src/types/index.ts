export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'agente';
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface Instance {
  id: string;
  name: string;
  status: 'created' | 'connecting' | 'connected' | 'disconnected' | 'error';
  phoneNumber: string | null;
  profileName: string | null;
  profilePicture: string | null;
  qrcode: string | null;
  qrcodeUrl: string | null;
  createdAt: string;
  connectedAt: string | null;
}

export interface Conversation {
  id: string;
  remoteJid: string;
  pushName: string;
  profilePicture: string | null;
  lastMessage: string;
  lastMessageTime: number;
  unreadCount: number;
  status: string;
  instanceId: string;
}

export interface Message {
  id: string;
  remoteJid: string;
  fromMe: boolean;
  message: string;
  timestamp: number;
  status: string;
}

export interface Contact {
  id: string;
  remoteJid: string;
  pushName: string;
  profilePicture: string | null;
  phoneNumber: string | null;
  instanceId: string;
}

export interface DashboardStats {
  totalInstances: number;
  activeInstances: number;
  totalConversations: number;
  totalMessages: number;
  messagesToday: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
