import { create } from 'zustand';

export type ModalType =
  | 'none'
  | 'createServer'
  | 'createPoll'
  | 'suggestions'
  | 'aiSummary'
  | 'settings';

interface UIState {
  currentServerId: string | null;
  currentChannelId: string | null;
  currentDMId: string | null;
  isDMsView: boolean;
  activeFocusRoomId: string | null;
  showMembersSidebar: boolean;
  activeModal: ModalType;
  preferredLanguage: string;
  theme: 'dark' | 'midnight';
  replyingToMessage: {
    id: string;
    senderName: string;
    content: string;
  } | null;

  setCurrentServer: (serverId: string | null) => void;
  setCurrentChannel: (channelId: string | null) => void;
  setCurrentDM: (dmId: string | null) => void;
  setActiveFocusRoom: (roomId: string | null) => void;
  toggleMembersSidebar: () => void;
  openModal: (modal: ModalType) => void;
  closeModal: () => void;
  setPreferredLanguage: (lang: string) => void;
  setTheme: (theme: 'dark' | 'midnight') => void;
  setReplyingTo: (msg: { id: string; senderName: string; content: string } | null) => void;
}

export const useUIStore = create<UIState>(set => ({
  currentServerId: null,
  currentChannelId: null,
  currentDMId: null,
  isDMsView: false,
  activeFocusRoomId: null,
  showMembersSidebar: true,
  activeModal: 'none',
  preferredLanguage: 'ur',
  theme: 'dark',
  replyingToMessage: null,

  setCurrentServer: serverId =>
    set({
      currentServerId: serverId,
      isDMsView: serverId === null,
      activeFocusRoomId: null,
    }),

  setCurrentChannel: channelId =>
    set({
      currentChannelId: channelId,
      activeFocusRoomId: null,
      replyingToMessage: null,
    }),

  setCurrentDM: dmId =>
    set({
      currentDMId: dmId,
      currentServerId: null,
      isDMsView: true,
      currentChannelId: null,
      activeFocusRoomId: null,
      replyingToMessage: null,
    }),

  setActiveFocusRoom: roomId =>
    set({
      activeFocusRoomId: roomId,
      currentChannelId: null,
    }),

  toggleMembersSidebar: () =>
    set(state => ({ showMembersSidebar: !state.showMembersSidebar })),

  openModal: modal => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: 'none' }),
  setPreferredLanguage: lang => set({ preferredLanguage: lang }),
  setTheme: theme => set({ theme }),
  setReplyingTo: msg => set({ replyingToMessage: msg }),
}));
