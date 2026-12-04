export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type MemberRole = 'OWNER' | 'ADMIN' | 'MODERATOR' | 'MEMBER';
export type ChannelType = 'TEXT' | 'VOICE' | 'FOCUS';
export type FocusPhase = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK' | 'IDLE';
export type SuggestionStatus = 'OPEN' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'IMPLEMENTED';
export type FriendshipStatus = 'PENDING' | 'ACCEPTED' | 'BLOCKED';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string | null;
  status: UserStatus;
  customStatus?: string | null;
  bannerColor?: string | null;
  bio?: string | null;
  createdAt: string;
}

export interface AuthUser extends UserProfile {}

export interface SessionInfo {
  id: string;
  userId: string;
  expiresAt: string;
}

export interface Server {
  id: string;
  name: string;
  icon: string | null;
  description: string | null;
  ownerId: string;
  createdAt: string;
  membersCount?: number;
  channels?: Channel[];
  categories?: ChannelCategory[];
  members?: ServerMember[];
  focusRooms?: FocusRoom[];
  currentUserRole?: MemberRole;
}

export interface ServerMember {
  id: string;
  serverId: string;
  userId: string;
  role: MemberRole;
  nickname: string | null;
  joinedAt: string;
  user: UserProfile;
}

export interface ChannelCategory {
  id: string;
  serverId: string;
  name: string;
  position: number;
  channels?: Channel[];
}

export interface Channel {
  id: string;
  serverId: string;
  categoryId: string | null;
  name: string;
  type: ChannelType;
  topic: string | null;
  position: number;
  createdAt: string;
  unreadCount?: number;
}

export interface MessageReaction {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  user?: {
    id: string;
    username: string;
    displayName: string;
  };
}

export interface Message {
  id: string;
  channelId: string | null;
  directConversationId: string | null;
  senderId: string;
  sender: UserProfile;
  content: string;
  originalContent?: string | null;
  isEdited: boolean;
  replyToId: string | null;
  replyTo?: {
    id: string;
    sender: {
      id: string;
      displayName: string;
      username: string;
    };
    content: string;
  } | null;
  reactions: MessageReaction[];
  attachments?: Attachment[];
  poll?: Poll | null;
  translation?: {
    targetLanguage: string;
    translatedText: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface DirectConversation {
  id: string;
  isGroup: boolean;
  name: string | null;
  createdAt: string;
  updatedAt: string;
  participants: {
    id: string;
    conversationId: string;
    userId: string;
    user: UserProfile;
  }[];
  otherParticipant?: UserProfile | null;
  lastMessage?: Message | null;
  unreadCount?: number;
}

export interface FriendRelation {
  id: string;
  userId: string;
  friendId: string;
  status: FriendshipStatus;
  requesterId: string;
  createdAt: string;
  friend: UserProfile;
}

export interface FocusParticipant {
  id: string;
  roomId: string;
  userId: string;
  user: UserProfile;
  joinedAt: string;
}

export interface FocusRoom {
  id: string;
  serverId: string;
  name: string;
  description: string | null;
  hostId: string;
  host: UserProfile;
  phase: FocusPhase;
  durationSeconds: number;
  remainingSeconds: number;
  isPaused: boolean;
  startedAt: string | null;
  endsAt: string | null;
  completedSessionsCount: number;
  participants: FocusParticipant[];
  createdAt: string;
}

export interface PollOption {
  id: string;
  pollId: string;
  text: string;
  voteCount: number;
  percentage: number;
}

export interface Poll {
  id: string;
  channelId: string;
  messageId?: string | null;
  creatorId: string;
  creator: UserProfile;
  question: string;
  options: PollOption[];
  isClosed: boolean;
  expiresAt: string | null;
  totalVotes: number;
  userVotedOptionId?: string | null;
  createdAt: string;
}

export interface Suggestion {
  id: string;
  serverId: string;
  title: string;
  description: string;
  status: SuggestionStatus;
  upvotesCount: number;
  userHasUpvoted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AISummary {
  conversationId: string;
  channelName: string;
  messageRange: number;
  overview: string;
  keyDiscussionPoints: string[];
  importantDecisions: string[];
  actionItems: string[];
  openQuestions: string[];
  generatedAt: string;
  isDemoFallback?: boolean;
  provider?: string;
}

export interface TranslationResult {
  messageId: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  provider: string;
  fromCache: boolean;
  isDemoFallback?: boolean;
  unsupported?: boolean;
  providerUnavailable?: boolean;
  rateLimited?: boolean;
  manualSource?: boolean;
  error?: string;
  isSameLanguage?: boolean;
}

export interface Attachment {
  id: string;
  messageId: string;
  originalName: string;
  storageName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export interface VoiceParticipant {
  socketId: string;
  user: UserProfile;
  channelId: string;
  isMuted: boolean;
  isDeafened: boolean;
  joinedAt: string;
}

export interface VoiceState {
  channelId: string | null;
  channelName?: string;
  serverId?: string;
  serverName?: string;
  participants: VoiceParticipant[];
  isMuted: boolean;
  isDeafened: boolean;
  isConnected: boolean;
}

export interface UnreadState {
  channelId?: string;
  directConversationId?: string;
  unreadCount: number;
  lastReadAt?: string;
}

export interface SearchMessageResult {
  id: string;
  content: string;
  createdAt: string;
  channelId: string | null;
  channelName?: string;
  serverId: string | null;
  serverName?: string;
  directConversationId: string | null;
  sender: UserProfile;
  attachments?: Attachment[];
}

export interface SearchResponse {
  results: SearchMessageResult[];
  total: number;
  page: number;
  hasMore: boolean;
}
