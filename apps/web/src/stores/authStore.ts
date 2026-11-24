import { create } from 'zustand';
import { AuthUser, LoginInput, RegisterInput, UpdateProfileInput } from '@discord-clone/shared';
import { apiRequest } from '../services/api';
import { getSocket } from '../services/socket';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  checkAuth: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  checkAuth: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiRequest<{ user: AuthUser }>('/api/auth/me');
      set({ user: data.user, isAuthenticated: true, isLoading: false });
      // Reconnect socket with authenticated session
      getSocket().connect();
    } catch (_) {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  login: async (input: LoginInput) => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      set({ user: data.user, isAuthenticated: true, isLoading: false });
      getSocket().connect();
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  register: async (input: RegisterInput) => {
    set({ isLoading: true, error: null });
    try {
      const data = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      set({ user: data.user, isAuthenticated: true, isLoading: false });
      getSocket().connect();
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch (_) {}
    getSocket().disconnect();
    set({ user: null, isAuthenticated: false });
  },

  updateProfile: async (input: UpdateProfileInput) => {
    try {
      const data = await apiRequest<{ user: AuthUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
      set({ user: data.user });
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
