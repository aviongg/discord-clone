import { create } from 'zustand';
import { MemberRole, UserProfile } from '@discord-clone/shared';

export type ModalType =
  | 'none'
  | 'createServer'
  | 'createPoll'
  | 'createChannel'
  | 'createFocusRoom'
  | 'createDM'
  | 'suggestions'
  | 'aiSummary'
  | 'settings';

export interface ProfilePopoverState {
  user: UserProfile;
  role?: MemberRole | string;
}

interface UIState {
  currentServerId: string | null;
  currentChannelId: string | null;
  currentDMId: string | null;
  isDMsView: boolean;
  activeFocusRoomId: string | null;
  activeVoiceChannelId: string | null;
  showMembersSidebar: boolean;
  activeModal: ModalType;
  modalCategoryId: string | null;
  preferredLanguage: string;
  theme: 'dark' | 'midnight';
  replyingToMessage: {
    id: string;
    senderName: string;
    content: string;
  } | null;
  profilePopover: ProfilePopoverState | null;

  setCurrentServer: (serverId: string | null) => void;
  setCurrentChannel: (channelId: string | null, serverId?: string | null) => void;
  setCurrentDM: (dmId: string | null) => void;
  setActiveFocusRoom: (roomId: string | null, serverId?: string | null) => void;
  setActiveVoiceChannel: (channelId: string | null, serverId?: string | null) => void;
  toggleMembersSidebar: () => void;
  openModal: (modal: ModalType, categoryId?: string | null) => void;
  closeModal: () => void;
  setPreferredLanguage: (lang: string) => void;
  setTheme: (theme: 'dark' | 'midnight') => void;
  setReplyingTo: (msg: { id: string; senderName: string; content: string } | null) => void;
  setProfilePopover: (popover: ProfilePopoverState | null) => void;
}

function pushRoute(path: string) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname !== path) {
    window.history.pushState(null, '', path);
  }
  try {
    localStorage.setItem('discord_last_route', path);
  } catch (_) {}
}

export const useUIStore = create<UIState>((set, get) => ({
  currentServerId: null,
  currentChannelId: null,
  currentDMId: null,
  isDMsView: false,
  activeFocusRoomId: null,
  activeVoiceChannelId: null,
  showMembersSidebar: true,
  activeModal: 'none',
  modalCategoryId: null,
  preferredLanguage: localStorage.getItem('discord_preferred_lang') || 'ur',
  theme: (localStorage.getItem('discord_theme') as 'dark' | 'midnight') || 'dark',
  replyingToMessage: null,
  profilePopover: null,

  setCurrentServer: serverId => {
    if (serverId === null) {
      pushRoute('/channels/@me');
    }
    set({
      currentServerId: serverId,
      isDMsView: serverId === null,
      activeFocusRoomId: null,
      activeVoiceChannelId: null,
    });
  },

  setCurrentChannel: (channelId, serverId) => {
    const sid = serverId !== undefined ? serverId : get().currentServerId;
    if (sid && channelId) {
      pushRoute(`/channels/${sid}/${channelId}`);
    }
    set({
      currentChannelId: channelId,
      isDMsView: false,
      activeFocusRoomId: null,
      activeVoiceChannelId: null,
      replyingToMessage: null,
    });
  },

  setCurrentDM: dmId => {
    pushRoute(dmId ? `/channels/@me/${dmId}` : '/channels/@me');
    set({
      currentDMId: dmId,
      currentServerId: null,
      isDMsView: true,
      currentChannelId: null,
      activeFocusRoomId: null,
      activeVoiceChannelId: null,
      replyingToMessage: null,
    });
  },

  setActiveFocusRoom: (roomId, serverId) => {
    const sid = serverId !== undefined ? serverId : get().currentServerId;
    if (sid && roomId) {
      pushRoute(`/channels/${sid}/focus/${roomId}`);
    }
    set({
      activeFocusRoomId: roomId,
      isDMsView: false,
      currentChannelId: null,
      activeVoiceChannelId: null,
    });
  },

  setActiveVoiceChannel: (channelId, serverId) => {
    const sid = serverId !== undefined ? serverId : get().currentServerId;
    if (sid && channelId) {
      pushRoute(`/channels/${sid}/voice/${channelId}`);
    }
    set({
      activeVoiceChannelId: channelId,
      isDMsView: false,
      currentChannelId: null,
      activeFocusRoomId: null,
    });
  },

  toggleMembersSidebar: () =>
    set(state => ({ showMembersSidebar: !state.showMembersSidebar })),

  openModal: (modal, categoryId = null) =>
    set({ activeModal: modal, modalCategoryId: categoryId }),
  closeModal: () => set({ activeModal: 'none', modalCategoryId: null }),
  setPreferredLanguage: lang => {
    try {
      localStorage.setItem('discord_preferred_lang', lang);
    } catch (_) {}
    set({ preferredLanguage: lang });
  },
  setTheme: theme => {
    try {
      localStorage.setItem('discord_theme', theme);
    } catch (_) {}
    set({ theme });
  },
  setReplyingTo: msg => set({ replyingToMessage: msg }),
  setProfilePopover: profilePopover => set({ profilePopover }),
}));
