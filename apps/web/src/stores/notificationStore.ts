import { create } from 'zustand';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { apiRequest } from '../services/api';
import { getSocket } from '../services/socket';
import { playMessageSound, playDMSound } from '../services/sound';
import { useAuthStore } from './authStore';

interface NotificationState {
  channelUnreads: Record<string, number>;
  serverUnreads: Record<string, number>;
  dmUnreads: Record<string, number>;
  channelLastReadAt: Record<string, string>;
  dmLastReadAt: Record<string, string>;
  channelUnreadSnapshot: Record<string, { lastReadAt: string | null; unreadCount: number }>;
  dmUnreadSnapshot: Record<string, { lastReadAt: string | null; unreadCount: number }>;
  soundEnabled: boolean;

  fetchUnreads: () => Promise<void>;
  markChannelAsRead: (channelId: string, serverId?: string) => Promise<void>;
  markDMAsRead: (directConversationId: string) => Promise<void>;
  clearUnreadSnapshot: (roomId: string, isDm?: boolean) => void;
  toggleSound: () => void;
  initNotificationSocketListeners: () => void;
}

let listenersInitialized = false;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  channelUnreads: {},
  serverUnreads: {},
  dmUnreads: {},
  channelLastReadAt: {},
  dmLastReadAt: {},
  channelUnreadSnapshot: {},
  dmUnreadSnapshot: {},
  soundEnabled: localStorage.getItem('discord_sound_enabled') !== 'false',

  fetchUnreads: async () => {
    try {
      const data = await apiRequest<{
        channelUnreads: Record<string, number>;
        serverUnreads: Record<string, number>;
        dmUnreads: Record<string, number>;
        channelLastReadAt?: Record<string, string>;
        dmLastReadAt?: Record<string, string>;
      }>('/api/notifications/unreads');

      set({
        channelUnreads: data.channelUnreads || {},
        serverUnreads: data.serverUnreads || {},
        dmUnreads: data.dmUnreads || {},
        channelLastReadAt: data.channelLastReadAt || {},
        dmLastReadAt: data.dmLastReadAt || {},
      });
    } catch (_) {}
  },

  markChannelAsRead: async (channelId: string, serverId?: string) => {
    // Capture prior read boundary snapshot before clearing badge so ChatArea can show NEW divider
    set(state => {
      const currentChannelCount = state.channelUnreads[channelId] || 0;
      if (currentChannelCount === 0) return state;

      const prevLastRead = state.channelLastReadAt[channelId] || null;
      const newChannelUnreads = { ...state.channelUnreads };
      delete newChannelUnreads[channelId];

      const newServerUnreads = { ...state.serverUnreads };
      if (serverId && newServerUnreads[serverId]) {
        const remaining = newServerUnreads[serverId] - currentChannelCount;
        if (remaining > 0) {
          newServerUnreads[serverId] = remaining;
        } else {
          delete newServerUnreads[serverId];
        }
      }

      return {
        channelUnreads: newChannelUnreads,
        serverUnreads: newServerUnreads,
        channelUnreadSnapshot: {
          ...state.channelUnreadSnapshot,
          [channelId]: { lastReadAt: prevLastRead, unreadCount: currentChannelCount },
        },
        channelLastReadAt: { ...state.channelLastReadAt, [channelId]: new Date().toISOString() },
      };
    });

    try {
      await apiRequest('/api/notifications/mark-read', {
        method: 'POST',
        body: JSON.stringify({ channelId }),
      });
    } catch (_) {}
  },

  markDMAsRead: async (directConversationId: string) => {
    set(state => {
      const currentDmCount = state.dmUnreads[directConversationId] || 0;
      if (currentDmCount === 0) return state;
      const prevLastRead = state.dmLastReadAt[directConversationId] || null;
      const newDmUnreads = { ...state.dmUnreads };
      delete newDmUnreads[directConversationId];
      return {
        dmUnreads: newDmUnreads,
        dmUnreadSnapshot: {
          ...state.dmUnreadSnapshot,
          [directConversationId]: { lastReadAt: prevLastRead, unreadCount: currentDmCount },
        },
        dmLastReadAt: { ...state.dmLastReadAt, [directConversationId]: new Date().toISOString() },
      };
    });

    try {
      await apiRequest('/api/notifications/mark-read', {
        method: 'POST',
        body: JSON.stringify({ directConversationId }),
      });
    } catch (_) {}
  },

  clearUnreadSnapshot: (roomId: string, isDm = false) => {
    set(state => {
      if (isDm) {
        if (!state.dmUnreadSnapshot[roomId]) return state;
        const next = { ...state.dmUnreadSnapshot };
        delete next[roomId];
        return { dmUnreadSnapshot: next };
      }
      if (!state.channelUnreadSnapshot[roomId]) return state;
      const next = { ...state.channelUnreadSnapshot };
      delete next[roomId];
      return { channelUnreadSnapshot: next };
    });
  },

  toggleSound: () => {
    set(state => {
      const next = !state.soundEnabled;
      localStorage.setItem('discord_sound_enabled', String(next));
      return { soundEnabled: next };
    });
  },

  initNotificationSocketListeners: () => {
    if (listenersInitialized) return;
    listenersInitialized = true;
    const socket = getSocket();

    socket.on(SOCKET_EVENTS.UNREAD_UPDATE, (data: { channelId?: string; serverId?: string; directConversationId?: string; senderId?: string }) => {
      const currentUserId = useAuthStore.getState().user?.id;
      if (data.senderId && data.senderId === currentUserId) {
        return; // do not alert on own messages
      }

      const { soundEnabled } = get();

      if (data.channelId && data.serverId) {
        if (soundEnabled) {
          playMessageSound();
        }
        set(state => ({
          channelUnreads: {
            ...state.channelUnreads,
            [data.channelId!]: (state.channelUnreads[data.channelId!] || 0) + 1,
          },
          serverUnreads: {
            ...state.serverUnreads,
            [data.serverId!]: (state.serverUnreads[data.serverId!] || 0) + 1,
          },
        }));
      } else if (data.directConversationId) {
        if (soundEnabled) {
          playDMSound();
        }
        set(state => ({
          dmUnreads: {
            ...state.dmUnreads,
            [data.directConversationId!]: (state.dmUnreads[data.directConversationId!] || 0) + 1,
          },
        }));
      }
    });
  },
}));
