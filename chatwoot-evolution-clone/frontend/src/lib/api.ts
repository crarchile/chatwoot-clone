import axios from 'axios';
import { User, Instance, Conversation, Message, Contact, ApiResponse } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (email: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (name: string, email: string, password: string, role = 'agente') => {
    const response = await api.post('/auth/register', { name, email, password, role });
    return response.data;
  },

  getMe: async (): Promise<ApiResponse<User>> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const instancesApi = {
  getAll: async (): Promise<ApiResponse<Instance[]>> => {
    const response = await api.get('/instances');
    return response.data;
  },

  create: async (name: string, evolutionApiKey?: string): Promise<ApiResponse<Instance>> => {
    const response = await api.post('/instances', { name, evolutionApiKey });
    return response.data;
  },

  connect: async (id: string): Promise<ApiResponse<{ status: string; qrcode: string | null; qrcodeUrl: string | null }>> => {
    const response = await api.get(`/instances/${id}/connect`);
    return response.data;
  },

  getStatus: async (id: string): Promise<ApiResponse<any>> => {
    const response = await api.get(`/instances/${id}/status`);
    return response.data;
  },

  disconnect: async (id: string): Promise<ApiResponse<any>> => {
    const response = await api.post(`/instances/${id}/disconnect`);
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<any>> => {
    const response = await api.delete(`/instances/${id}`);
    return response.data;
  },

  getQrcode: async (id: string): Promise<ApiResponse<{ qrcode: string | null; qrcodeUrl: string | null; status: string }>> => {
    const response = await api.get(`/instances/${id}/qrcode`);
    return response.data;
  },
};

export const conversationsApi = {
  getAll: async (instanceId: string): Promise<ApiResponse<Conversation[]>> => {
    const response = await api.get('/conversations', { params: { instanceId } });
    return response.data;
  },

  getMessages: async (instanceId: string, remoteJid: string): Promise<ApiResponse<Message[]>> => {
    const response = await api.get(`/conversations/${instanceId}/${remoteJid}/messages`);
    return response.data;
  },

  sendMessage: async (instanceId: string, to: string, message: string, quotedMessage?: any): Promise<ApiResponse<Message>> => {
    const response = await api.post(`/conversations/${instanceId}/messages`, { to, message, quotedMessage });
    return response.data;
  },

  markAsRead: async (instanceId: string, remoteJid: string): Promise<ApiResponse<any>> => {
    const response = await api.post(`/conversations/${instanceId}/mark-read`, { remoteJid });
    return response.data;
  },
};

export const contactsApi = {
  getAll: async (instanceId: string, search?: string): Promise<ApiResponse<Contact[]>> => {
    const response = await api.get('/contacts', { params: { instanceId, search } });
    return response.data;
  },

  getOne: async (instanceId: string, remoteJid: string): Promise<ApiResponse<Contact>> => {
    const response = await api.get(`/contacts/${remoteJid}`, { params: { instanceId } });
    return response.data;
  },
};

export default api;
