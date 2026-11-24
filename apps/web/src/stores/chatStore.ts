import { create } from 'zustand';
import { Message, MessageReaction, TranslationResult, SOCKET_EVENTS } from '@discord-clone/shared';
import { apiRequest } from '../services/api';
import { getSocket } from '../services/socket';

interface ChatState {
  messages: Message[];
  isLoading: boolean;
  typingUsers: { channelId: string; user: { id: string; displayName: string } }[];
  translations: Record<string, TranslationResult>; // messageId -> translation
  fetchMessages: (channelId: string) => Promise<void>;
  fetchDMMessages: (dmId: string) => Promise<void>;
  sendMessage: (channelId: string, content: string, replyToId?: string | null, attachmentIds?: string[]) => Promise<void>;
  sendDMMessage: (dmId: string, content: string, replyToId?: string | null, attachmentIds?: string[]) => Promise<void>;
  toggleReaction: (messageId: string, emoji: string) => Promise<void>;
  translateMessage: (messageId: string, targetLanguage: string) => Promise<void>;
  initSocketListeners: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  typingUsers: [],
  translations: {},

  fetchMessages: async (channelId: string) => {
    set({ isLoading: true });
    try {
      const messages = await apiRequest<Message[]>(`/api/channels/${channelId}/messages`);
      set({ messages, isLoading: false });
    } catch (_) {
      set({ isLoading: false });
    }
  },

  fetchDMMessages: async (dmId: string) => {
    set({ isLoading: true });
    try {
      const messages = await apiRequest<Message[]>(`/api/dms/${dmId}/messages`);
      set({ messages, isLoading: false });
    } catch (_) {
      set({ isLoading: false });
    }
  },

  sendMessage: async (channelId: string, content: string, replyToId?: string | null, attachmentIds?: string[]) => {
    const newMessage = await apiRequest<Message>(`/api/channels/${channelId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, replyToId, attachmentIds }),
    });

    set(state => {
      if (state.messages.some(m => m.id === newMessage.id)) return state;
      return { messages: [...state.messages, newMessage] };
    });
  },

  sendDMMessage: async (dmId: string, content: string, replyToId?: string | null, attachmentIds?: string[]) => {
    const newMessage = await apiRequest<Message>(`/api/dms/${dmId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, replyToId, attachmentIds }),
    });

    set(state => {
      if (state.messages.some(m => m.id === newMessage.id)) return state;
      return { messages: [...state.messages, newMessage] };
    });
  },

  toggleReaction: async (messageId: string, emoji: string) => {
    const data = await apiRequest<{ messageId: string; reactions: MessageReaction[] }>(
      `/api/messages/${messageId}/reactions`,
      {
        method: 'POST',
        body: JSON.stringify({ emoji }),
      }
    );

    set(state => ({
      messages: state.messages.map(m =>
        m.id === messageId ? { ...m, reactions: data.reactions } : m
      ),
    }));
  },

  translateMessage: async (messageId: string, targetLanguage: string) => {
    const result = await apiRequest<TranslationResult>('/api/translations', {
      method: 'POST',
      body: JSON.stringify({ messageId, targetLanguage }),
    });

    set(state => ({
      translations: {
        ...state.translations,
        [messageId]: result,
      },
    }));
  },

  initSocketListeners: () => {
    const socket = getSocket();

    socket.off(SOCKET_EVENTS.MESSAGE_NEW);
    socket.off(SOCKET_EVENTS.MESSAGE_UPDATE);
    socket.off(SOCKET_EVENTS.MESSAGE_DELETE);
    socket.off(SOCKET_EVENTS.REACTION_UPDATE);
    socket.off(SOCKET_EVENTS.USER_TYPING);

    socket.on(SOCKET_EVENTS.MESSAGE_NEW, (message: Message) => {
      set(state => {
        if (state.messages.some(m => m.id === message.id)) return state;
        return { messages: [...state.messages, message] };
      });
    });

    socket.on(SOCKET_EVENTS.MESSAGE_UPDATE, (updated: Message) => {
      set(state => ({
        messages: state.messages.map(m => (m.id === updated.id ? updated : m)),
      }));
    });

    socket.on(SOCKET_EVENTS.MESSAGE_DELETE, ({ messageId }: { messageId: string }) => {
      set(state => ({
        messages: state.messages.filter(m => m.id !== messageId),
      }));
    });

    socket.on(
      SOCKET_EVENTS.REACTION_UPDATE,
      ({ messageId, reactions }: { messageId: string; reactions: MessageReaction[] }) => {
        set(state => ({
          messages: state.messages.map(m =>
            m.id === messageId ? { ...m, reactions } : m
          ),
        }));
      }
    );

    socket.on(
      SOCKET_EVENTS.USER_TYPING,
      ({ channelId, user, isTyping }: { channelId: string; user: any; isTyping: boolean }) => {
        set(state => {
          if (isTyping) {
            const filtered = state.typingUsers.filter(u => u.user.id !== user.id);
            return { typingUsers: [...filtered, { channelId, user }] };
          } else {
            return { typingUsers: state.typingUsers.filter(u => u.user.id !== user.id) };
          }
        });
      }
    );
  },
}));
