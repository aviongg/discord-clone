export const SOCKET_EVENTS = {
  // Client to Server
  JOIN_SERVER: 'server:join',
  LEAVE_SERVER: 'server:leave',
  JOIN_CHANNEL: 'channel:join',
  LEAVE_CHANNEL: 'channel:leave',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  
  // Focus Rooms
  FOCUS_JOIN: 'focus:join',
  FOCUS_LEAVE: 'focus:leave',
  FOCUS_ACTION: 'focus:action',

  // WebRTC Voice Channels
  VOICE_JOIN: 'voice:join',
  VOICE_LEAVE: 'voice:leave',
  VOICE_PARTICIPANTS: 'voice:participants',
  VOICE_PEER_JOINED: 'voice:peer-joined',
  VOICE_PEER_LEFT: 'voice:peer-left',
  VOICE_OFFER: 'voice:offer',
  VOICE_ANSWER: 'voice:answer',
  VOICE_ICE_CANDIDATE: 'voice:ice-candidate',
  VOICE_STATE: 'voice:state',

  // Notifications & Read States
  UNREAD_UPDATE: 'unread:update',
  MARK_READ: 'unread:mark-read',
  
  // Server to Client
  MESSAGE_NEW: 'message:new',
  MESSAGE_UPDATE: 'message:update',
  MESSAGE_DELETE: 'message:delete',
  REACTION_UPDATE: 'reaction:update',
  USER_TYPING: 'user:typing',
  PRESENCE_CHANGE: 'presence:change',
  FOCUS_STATE: 'focus:state',
  POLL_UPDATE: 'poll:update',
  SUGGESTION_UPDATE: 'suggestion:update',
} as const;

export const FOCUS_PRESETS = {
  FOCUS_DURATION: 25 * 60, // 25 minutes
  SHORT_BREAK: 5 * 60,     // 5 minutes
  LONG_BREAK: 15 * 60,     // 15 minutes
  SESSIONS_BEFORE_LONG_BREAK: 4,
} as const;

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
] as const;

export const UI_DIMENSIONS = {
  SERVER_RAIL_WIDTH: 72,
  CHANNEL_SIDEBAR_WIDTH: 240,
  MEMBERS_SIDEBAR_WIDTH: 240,
  HEADER_HEIGHT: 48,
  USER_PANEL_HEIGHT: 53,
} as const;
