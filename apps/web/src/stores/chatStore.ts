import { create } from 'zustand';
import { Message, MessageReaction, TranslationResult, SOCKET_EVENTS } from '@discord-clone/shared';
import { apiRequest } from '../services/api';
import { getSocket } from '../services/socket';

interface ChatState {
  messages: Message[];
  isLoading: boolean;
  typingUsers: { channelId: string; user: { id: string; displayName: string } }[];
  // roomId (channelId or dmId) -> saved scrollTop offset
  scrollPositions: Record<string, number>;
  // messageId -> targetLanguage -> TranslationResult
  translations: Record<string, Record<string, TranslationResult>>;
  // messageId -> currently displayed targetLanguage (or null for original)
  activeTranslationLang: Record<string, string | null>;
  // messageId -> last chosen language (so "View Translation" restores last viewed language)
  lastTranslationLang: Record<string, string>;
  // messageId -> error string if translation request failed
  translationErrors: Record<string, string | null>;
  onDMMessageReceived?: (message: Message) => void;

  setScrollPosition: (roomId: string, scrollTop: number) => void;
  fetchMessages: (channelId: string) => Promise<void>;
  fetchDMMessages: (dmId: string) => Promise<void>;
  sendMessage: (channelId: string, content: string, replyToId?: string | null, attachmentIds?: string[]) => Promise<void>;
  sendDMMessage: (dmId: string, content: string, replyToId?: string | null, attachmentIds?: string[]) => Promise<void>;
  editMessage: (messageId: string, content: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  toggleReaction: (messageId: string, emoji: string) => Promise<void>;
  translateMessage: (messageId: string, targetLanguage: string, sourceLanguage?: string) => Promise<TranslationResult>;
  setActiveTranslationLang: (messageId: string, lang: string | null) => void;
  setOnDMMessageReceived: (cb: ((message: Message) => void) | undefined) => void;
  initSocketListeners: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  typingUsers: [],
  scrollPositions: {},
  translations: {},
  activeTranslationLang: {},
  lastTranslationLang: {},
  translationErrors: {},
  onDMMessageReceived: undefined,

  setScrollPosition: (roomId: string, scrollTop: number) =>
    set(state => ({
      scrollPositions: { ...state.scrollPositions, [roomId]: scrollTop },
    })),

  fetchMessages: async (channelId: string) => {
    set({ isLoading: true });
    try {
      const messages = await apiRequest<Message[]>(`/api/channels/${channelId}/messages`);
      // Deduplicate by id in case a socket message raced with REST fetch
      const unique = Array.from(new Map(messages.map(m => [m.id, m])).values());
      set({ messages: unique, isLoading: false });
    } catch (_) {
      set({ messages: [], isLoading: false });
    }
  },

  fetchDMMessages: async (dmId: string) => {
    set({ isLoading: true });
    try {
      const messages = await apiRequest<Message[]>(`/api/dms/${dmId}/messages`);
      const unique = Array.from(new Map(messages.map(m => [m.id, m])).values());
      set({ messages: unique, isLoading: false });
    } catch (_) {
      set({ messages: [], isLoading: false });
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

  editMessage: async (messageId: string, content: string) => {
    const updated = await apiRequest<Message>(`/api/messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    });

    set(state => {
      const nextTranslations = { ...state.translations };
      delete nextTranslations[messageId];
      const nextActiveLang = { ...state.activeTranslationLang };
      delete nextActiveLang[messageId];
      return {
        messages: state.messages.map(m => (m.id === messageId ? updated : m)),
        translations: nextTranslations,
        activeTranslationLang: nextActiveLang,
      };
    });
  },

  deleteMessage: async (messageId: string) => {
    await apiRequest(`/api/messages/${messageId}`, {
      method: 'DELETE',
    });

    set(state => ({
      messages: state.messages.filter(m => m.id !== messageId),
    }));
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

  translateMessage: async (messageId: string, targetLanguage: string, sourceLanguage?: string) => {
    // Clear prior error
    set(state => ({
      translationErrors: { ...state.translationErrors, [messageId]: null },
    }));

    const normalizedSource = sourceLanguage && sourceLanguage !== 'auto' ? sourceLanguage : undefined;

    // Reuse client cache if same originalText exists and manual source was not changed
    const msg = get().messages.find(m => m.id === messageId);
    const existing = get().translations[messageId]?.[targetLanguage];
    if (
      existing &&
      (!msg || existing.originalText === msg.content) &&
      (!normalizedSource || existing.sourceLanguage === normalizedSource) &&
      !existing.unsupported
    ) {
      set(state => ({
        activeTranslationLang: { ...state.activeTranslationLang, [messageId]: targetLanguage },
        lastTranslationLang: { ...state.lastTranslationLang, [messageId]: targetLanguage },
      }));
      return existing;
    }

    try {
      const result = await apiRequest<TranslationResult>('/api/translations', {
        method: 'POST',
        body: JSON.stringify({
          messageId,
          targetLanguage,
          ...(normalizedSource ? { sourceLanguage: normalizedSource } : {}),
        }),
      });

      set(state => ({
        translations: {
          ...state.translations,
          [messageId]: {
            ...(state.translations[messageId] || {}),
            [targetLanguage]: result,
          },
        },
        activeTranslationLang: {
          ...state.activeTranslationLang,
          [messageId]: targetLanguage,
        },
        lastTranslationLang: {
          ...state.lastTranslationLang,
          [messageId]: targetLanguage,
        },
      }));
      return result;
    } catch (err: any) {
      const errorMsg = err?.message || 'Translation failed';
      set(state => ({
        translationErrors: {
          ...state.translationErrors,
          [messageId]: errorMsg,
        },
      }));
      throw err;
    }
  },

  setActiveTranslationLang: (messageId, lang) => {
    set(state => ({
      activeTranslationLang: {
        ...state.activeTranslationLang,
        [messageId]: lang,
      },
      ...(lang ? { lastTranslationLang: { ...state.lastTranslationLang, [messageId]: lang } } : {}),
      translationErrors: {
        ...state.translationErrors,
        [messageId]: null,
      },
    }));
  },

  setOnDMMessageReceived: cb => set({ onDMMessageReceived: cb }),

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
      if (message.directConversationId) {
        get().onDMMessageReceived?.(message);
      }
    });

    socket.on(SOCKET_EVENTS.MESSAGE_UPDATE, (updated: Message) => {
      set(state => {
        const nextTranslations = { ...state.translations };
        delete nextTranslations[updated.id];
        const nextActiveLang = { ...state.activeTranslationLang };
        delete nextActiveLang[updated.id];
        return {
          messages: state.messages.map(m => (m.id === updated.id ? updated : m)),
          translations: nextTranslations,
          activeTranslationLang: nextActiveLang,
        };
      });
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
