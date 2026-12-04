import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { useVoiceStore } from '../../stores/voiceStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { Server, Channel, FocusRoom, DirectConversation } from '@discord-clone/shared';
import {
  Hash,
  Volume2,
  Timer,
  ChevronDown,
  Plus,
  Settings,
  Mic,
  MicOff,
  Headphones,
  Lightbulb,
  PhoneOff,
  Radio,
  Search,
  Users,
  BarChart2,
} from 'lucide-react';

interface ChannelSidebarProps {
  server: Server | null;
  channels: Channel[];
  focusRooms: FocusRoom[];
  dms: (DirectConversation & { otherParticipant?: any })[];
  onSelectChannel: (channel: Channel) => void;
  onSelectFocusRoom: (room: FocusRoom) => void;
  onSelectVoiceChannel: (channel: Channel) => void;
  onSelectDM: (dmId: string | null) => void;
}

export const ChannelSidebar: React.FC<ChannelSidebarProps> = ({
  server,
  channels,
  focusRooms,
  dms,
  onSelectChannel,
  onSelectFocusRoom,
  onSelectVoiceChannel,
  onSelectDM,
}) => {
  const { user } = useAuthStore();
  const {
    isDMsView,
    currentChannelId,
    currentDMId,
    activeFocusRoomId,
    activeVoiceChannelId,
    openModal,
  } = useUIStore();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [channelFilter, setChannelFilter] = useState('');
  const [dmFilter, setDmFilter] = useState('');
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    channel: Channel;
  } | null>(null);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const {
    isConnected: isVoiceConnected,
    rtcStatus,
    channelId: connectedVoiceChannelId,
    channelName: connectedVoiceChannelName,
    serverName: connectedVoiceServerName,
    serverVoiceUsers,
    isMuted: isVoiceMuted,
    isDeafened: isVoiceDeafened,
    leaveVoice,
    toggleMute,
    toggleDeafen,
    fetchChannelParticipants,
    initVoiceSocketListeners,
  } = useVoiceStore();

  const { channelUnreads, dmUnreads, markChannelAsRead, markDMAsRead } = useNotificationStore();

  const toggleCategory = (catName: string) => {
    setCollapsedCategories(prev => ({ ...prev, [catName]: !prev[catName] }));
  };

  const canManageChannels =
    server?.currentUserRole === 'OWNER' ||
    server?.currentUserRole === 'ADMIN' ||
    server?.currentUserRole === 'MODERATOR';

  const voiceChannels = channels
    .filter(c => c.type === 'VOICE')
    .filter(c => c.name.toLowerCase().includes(channelFilter.toLowerCase()));

  useEffect(() => {
    initVoiceSocketListeners();
    if (server) {
      voiceChannels.forEach(c => {
        fetchChannelParticipants(c.id);
      });
    }
  }, [server?.id, channels.length]);

  const filteredDms = dms
    .filter(dm => {
      if (!dmFilter.trim()) return true;
      const q = dmFilter.toLowerCase();
      if (dm.isGroup) {
        return (dm.name || '').toLowerCase().includes(q);
      }
      const other =
        dm.otherParticipant || dm.participants?.find(p => p.userId !== user?.id)?.user;
      return (
        (other?.displayName || '').toLowerCase().includes(q) ||
        (other?.username || '').toLowerCase().includes(q)
      );
    })
    .slice()
    .sort((a, b) => {
      const tA = new Date(a.lastMessage?.createdAt || a.updatedAt).getTime();
      const tB = new Date(b.lastMessage?.createdAt || b.updatedAt).getTime();
      return tB - tA;
    });

  // Group text channels by server.categories cleanly
  const textChannels = channels
    .filter(c => c.type === 'TEXT')
    .filter(c => c.name.toLowerCase().includes(channelFilter.toLowerCase()));

  const categories = (server?.categories || [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .filter(cat => cat.name !== 'FOCUS ROOMS' && cat.name !== 'VOICE CHANNELS');

  const categorizedGroups = categories
    .map(cat => ({
      id: cat.id,
      name: cat.name,
      channels: textChannels
        .filter(c => c.categoryId === cat.id)
        .sort((a, b) => a.position - b.position),
    }))
    .filter(group => group.channels.length > 0);

  const uncategorizedTextChannels = textChannels.filter(
    c => !c.categoryId || !categories.some(cat => cat.id === c.categoryId)
  );

  const renderStatusDot = (status?: string, bgBorder = 'border-[#2b2d31]') => {
    const color =
      status === 'online'
        ? 'bg-[#23a559]'
        : status === 'idle'
        ? 'bg-[#f0b232]'
        : status === 'dnd'
        ? 'bg-[#f23f43]'
        : 'bg-[#80848e]';
    return (
      <span
        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 ${bgBorder} ${color}`}
      />
    );
  };

  return (
    <div className="w-[240px] h-full bg-[#2b2d31] flex flex-col select-none shrink-0 z-10 border-r border-[#202225]/40">
      {/* Top Header */}
      {isDMsView ? (
        <div className="h-12 px-2.5 flex items-center border-b border-[#202225]/60 shrink-0">
          <div className="relative flex items-center w-full">
            <Search className="w-3.5 h-3.5 absolute left-2.5 text-[#949ba4] pointer-events-none" />
            <input
              type="text"
              value={dmFilter}
              onChange={e => setDmFilter(e.target.value)}
              placeholder="Find or start a conversation"
              className="w-full h-7 pl-8 pr-2 rounded bg-[#1e1f22] text-xs text-[#dbdee1] placeholder-[#949ba4] outline-none border border-transparent focus:border-[#5865f2]"
            />
          </div>
        </div>
      ) : (
        <div className="relative shrink-0">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="w-full h-12 px-4 flex items-center justify-between font-semibold text-[#f2f3f5] text-[15px] border-b border-[#202225]/60 hover:bg-[#35373c]/50 transition-colors cursor-pointer"
          >
            <span className="truncate">{server ? server.name : 'Direct Messages'}</span>
            <ChevronDown
              className={`w-4 h-4 text-[#949ba4] transition-transform duration-200 ${
                isMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isMenuOpen && server && (
            <div className="absolute top-13 left-2 right-2 bg-[#111214] rounded-md p-1.5 shadow-xl z-50 text-xs font-medium text-[#b5bac1] flex flex-col gap-0.5 border border-[#202225]">
              {canManageChannels && (
                <>
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      openModal('createChannel');
                    }}
                    className="flex items-center justify-between px-2.5 py-2 rounded hover:bg-[#5865f2] hover:text-white transition-colors text-left cursor-pointer"
                  >
                    <span>Create Channel</span>
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      openModal('createFocusRoom');
                    }}
                    className="flex items-center justify-between px-2.5 py-2 rounded hover:bg-[#5865f2] hover:text-white transition-colors text-left cursor-pointer"
                  >
                    <span>Create Focus Room</span>
                    <Timer className="w-4 h-4" />
                  </button>
                  <div className="h-[1px] bg-[#2b2d31] my-0.5" />
                </>
              )}
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  openModal('createPoll');
                }}
                className="flex items-center justify-between px-2.5 py-2 rounded hover:bg-[#5865f2] hover:text-white transition-colors text-left cursor-pointer"
              >
                <span>Create Poll</span>
                <BarChart2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  openModal('suggestions');
                }}
                className="flex items-center justify-between px-2.5 py-2 rounded hover:bg-[#5865f2] hover:text-white transition-colors text-left cursor-pointer"
              >
                <span>Server Suggestions</span>
                <Lightbulb className="w-4 h-4" />
              </button>
              <div className="h-[1px] bg-[#2b2d31] my-0.5" />
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  openModal('settings');
                }}
                className="flex items-center justify-between px-2.5 py-2 rounded hover:bg-[#35373c] hover:text-[#f2f3f5] transition-colors text-left cursor-pointer"
              >
                <span>User & App Settings</span>
                <Settings className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Middle Scrollable Navigation List */}
      {isDMsView ? (
        <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3">
          {/* Friends Tab Link */}
          <button
            onClick={() => onSelectDM(null)}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              !currentDMId
                ? 'bg-[#404249] text-white'
                : 'text-[#949ba4] hover:bg-[#35373c]/60 hover:text-[#dbdee1]'
            }`}
          >
            <Users className="w-5 h-5 shrink-0" />
            <span>Friends</span>
          </button>

          {/* Direct Messages Section */}
          <div>
            <div className="flex items-center justify-between px-2 text-[11px] font-bold text-[#949ba4] uppercase tracking-wider mb-1.5">
              <span>Direct Messages</span>
              <button
                onClick={() => openModal('createDM')}
                title="Create DM or Group DM"
                className="hover:text-white p-0.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-0.5">
              {filteredDms.map(dm => {
                const isSelected = currentDMId === dm.id;
                const unread = dmUnreads[dm.id] || 0;
                const other =
                  dm.otherParticipant || dm.participants?.find(p => p.userId !== user?.id)?.user;

                const title = dm.isGroup
                  ? dm.name ||
                    dm.participants
                      ?.filter(p => p.userId !== user?.id)
                      .map(p => p.user.displayName.split(' ')[0])
                      .join(', ') ||
                    'Group DM'
                  : other?.displayName || 'Direct Message';

                const subtitle = dm.isGroup
                  ? `${dm.participants?.length || 0} Members`
                  : dm.lastMessage?.content || other?.customStatus || `@${other?.username || 'user'}`;

                return (
                  <button
                    key={dm.id}
                    onClick={() => {
                      if (unread > 0) markDMAsRead(dm.id);
                      onSelectDM(dm.id);
                    }}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-left transition-colors group cursor-pointer ${
                      isSelected
                        ? 'bg-[#404249] text-white'
                        : unread > 0
                        ? 'text-white hover:bg-[#35373c]/60'
                        : 'text-[#949ba4] hover:bg-[#35373c]/60 hover:text-[#dbdee1]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {dm.isGroup ? (
                        <div className="w-8 h-8 rounded-full bg-[#5865f2] flex items-center justify-center text-white shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="relative w-8 h-8 rounded-full shrink-0">
                          <img
                            src={
                              other?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'
                            }
                            alt={title}
                            className="w-full h-full rounded-full object-cover"
                          />
                          {renderStatusDot(other?.status)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm truncate leading-tight ${
                            unread > 0 || isSelected ? 'font-semibold text-white' : 'font-medium'
                          }`}
                        >
                          {title}
                        </div>
                        <div className="text-[11px] text-[#949ba4] truncate leading-tight mt-0.5">
                          {subtitle}
                        </div>
                      </div>
                    </div>

                    {unread > 0 && !isSelected && (
                      <span className="ml-1.5 px-1.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-[#f23f43] text-white text-[10px] font-bold shrink-0">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </button>
                );
              })}

              {filteredDms.length === 0 && (
                <div className="px-2 py-4 text-xs text-[#80848e] text-center">
                  No matching conversations
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Quick Channel Filter Search */}
          <div className="px-2 pt-2 pb-1 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-2 text-[#949ba4] pointer-events-none" />
              <input
                type="text"
                value={channelFilter}
                onChange={e => setChannelFilter(e.target.value)}
                placeholder="Filter channels"
                className="w-full h-7 pl-7 pr-2 rounded bg-[#1e1f22] text-xs text-[#dbdee1] placeholder-[#80848e] outline-none border border-transparent focus:border-[#5865f2]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
            {/* Collaborative Focus Rooms Section */}
            {(focusRooms.length > 0 || canManageChannels) && (
              <div>
                <div
                  onClick={() => toggleCategory('FOCUS ROOMS')}
                  className="flex items-center justify-between px-1 text-[11px] font-bold text-[#949ba4] uppercase tracking-wider mb-1 cursor-pointer hover:text-[#dbdee1]"
                >
                  <div className="flex items-center gap-1">
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        collapsedCategories['FOCUS ROOMS'] ? '-rotate-90' : ''
                      }`}
                    />
                    <span>FOCUS ROOMS</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] bg-[#5865f2]/20 text-[#5865f2] px-1.5 py-0.5 rounded-full font-semibold">
                      POMODORO
                    </span>
                    {canManageChannels && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          openModal('createFocusRoom');
                        }}
                        title="Create Focus Room"
                        className="hover:text-white p-0.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {!collapsedCategories['FOCUS ROOMS'] && (
                  <div className="space-y-0.5">
                    {focusRooms.map(room => {
                      const isSelected = activeFocusRoomId === room.id;
                      const isRunning = room.phase !== 'IDLE' && !room.isPaused && room.remainingSeconds > 0;
                      return (
                        <button
                          key={room.id}
                          onClick={() => onSelectFocusRoom(room)}
                          className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors group cursor-pointer ${
                            isSelected
                              ? 'bg-[#404249] text-white font-medium'
                              : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Timer
                              className={`w-4 h-4 shrink-0 ${
                                isRunning ? 'text-[#23a559]' : 'text-[#949ba4]'
                              }`}
                            />
                            <span className="truncate">{room.name}</span>
                          </div>
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#1e1f22] text-[#dbdee1]">
                            {Math.floor(room.remainingSeconds / 60)}:
                            {(room.remainingSeconds % 60).toString().padStart(2, '0')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Categorized Text Channels */}
            {categorizedGroups.map(group => (
              <div key={group.id}>
                <div
                  onClick={() => toggleCategory(group.name)}
                  className="flex items-center justify-between px-1 text-[11px] font-bold text-[#949ba4] uppercase tracking-wider mb-1 cursor-pointer hover:text-[#dbdee1]"
                >
                  <div className="flex items-center gap-1">
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        collapsedCategories[group.name] ? '-rotate-90' : ''
                      }`}
                    />
                    <span>{group.name}</span>
                  </div>
                  {canManageChannels && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        openModal('createChannel', group.id);
                      }}
                      title={`Create Channel in ${group.name}`}
                      className="hover:text-white"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {!collapsedCategories[group.name] && (
                  <div className="space-y-0.5">
                    {group.channels.map(channel => {
                      const isSelected =
                        currentChannelId === channel.id && !activeFocusRoomId && !activeVoiceChannelId;
                      const unreadCount = channelUnreads[channel.id] || 0;
                      const hasUnread = unreadCount > 0 && !isSelected;

                      return (
                        <button
                          key={channel.id}
                          onClick={() => {
                            if (hasUnread) {
                              markChannelAsRead(channel.id, server?.id);
                            }
                            onSelectChannel(channel);
                          }}
                          onContextMenu={e => {
                            e.preventDefault();
                            setContextMenu({ x: e.clientX, y: e.clientY, channel });
                          }}
                          className={`relative w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors group cursor-pointer ${
                            isSelected
                              ? 'bg-[#404249] text-white font-medium'
                              : hasUnread
                              ? 'text-white font-semibold hover:bg-[#35373c]/50'
                              : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                          }`}
                        >
                          {hasUnread && (
                            <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1 h-2 bg-white rounded-r-full" />
                          )}
                          <div className="flex items-center gap-2 truncate">
                            <Hash
                              className={`w-4 h-4 shrink-0 ${
                                hasUnread || isSelected ? 'text-[#dbdee1]' : 'text-[#80848e]'
                              }`}
                            />
                            <span className="truncate">{channel.name}</span>
                          </div>
                          {hasUnread && (
                            <span className="px-1.5 py-0.2 rounded-full bg-[#f23f43] text-white text-[10px] font-bold">
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {/* Fallback Uncategorized Text Channels */}
            {uncategorizedTextChannels.length > 0 && (
              <div>
                <div
                  onClick={() => toggleCategory('TEXT CHANNELS')}
                  className="flex items-center justify-between px-1 text-[11px] font-bold text-[#949ba4] uppercase tracking-wider mb-1 cursor-pointer hover:text-[#dbdee1]"
                >
                  <div className="flex items-center gap-1">
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        collapsedCategories['TEXT CHANNELS'] ? '-rotate-90' : ''
                      }`}
                    />
                    <span>TEXT CHANNELS</span>
                  </div>
                  {canManageChannels && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        openModal('createChannel');
                      }}
                      title="Create Channel"
                      className="hover:text-white"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {!collapsedCategories['TEXT CHANNELS'] && (
                  <div className="space-y-0.5">
                    {uncategorizedTextChannels.map(channel => {
                      const isSelected =
                        currentChannelId === channel.id && !activeFocusRoomId && !activeVoiceChannelId;
                      const unreadCount = channelUnreads[channel.id] || 0;
                      const hasUnread = unreadCount > 0 && !isSelected;

                      return (
                        <button
                          key={channel.id}
                          onClick={() => {
                            if (hasUnread) {
                              markChannelAsRead(channel.id, server?.id);
                            }
                            onSelectChannel(channel);
                          }}
                          onContextMenu={e => {
                            e.preventDefault();
                            setContextMenu({ x: e.clientX, y: e.clientY, channel });
                          }}
                          className={`relative w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors group cursor-pointer ${
                            isSelected
                              ? 'bg-[#404249] text-white font-medium'
                              : hasUnread
                              ? 'text-white font-semibold hover:bg-[#35373c]/50'
                              : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                          }`}
                        >
                          {hasUnread && (
                            <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1 h-2 bg-white rounded-r-full" />
                          )}
                          <div className="flex items-center gap-2 truncate">
                            <Hash className="w-4 h-4 shrink-0 text-[#80848e]" />
                            <span className="truncate">{channel.name}</span>
                          </div>
                          {hasUnread && (
                            <span className="px-1.5 py-0.2 rounded-full bg-[#f23f43] text-white text-[10px] font-bold">
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Voice Channels Section (Real WebRTC) */}
            {voiceChannels.length > 0 && (
              <div>
                <div
                  onClick={() => toggleCategory('VOICE CHANNELS')}
                  className="flex items-center justify-between px-1 text-[11px] font-bold text-[#949ba4] uppercase tracking-wider mb-1 cursor-pointer hover:text-[#dbdee1]"
                >
                  <div className="flex items-center gap-1">
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        collapsedCategories['VOICE CHANNELS'] ? '-rotate-90' : ''
                      }`}
                    />
                    <span>VOICE CHANNELS</span>
                  </div>
                </div>

                {!collapsedCategories['VOICE CHANNELS'] && (
                  <div className="space-y-1">
                    {voiceChannels.map(channel => {
                      const isThisConnected = isVoiceConnected && connectedVoiceChannelId === channel.id;
                      const isVoiceSelected = activeVoiceChannelId === channel.id;
                      const channelParticipants = serverVoiceUsers[channel.id] || [];

                      return (
                        <div key={channel.id} className="flex flex-col">
                          <button
                            onClick={() => onSelectVoiceChannel(channel)}
                            className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors cursor-pointer group ${
                              isVoiceSelected
                                ? 'bg-[#404249] text-white font-medium'
                                : isThisConnected
                                ? 'bg-[#35373c] text-[#23a559] font-medium'
                                : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <Volume2
                                className={`w-4 h-4 shrink-0 ${
                                  isThisConnected ? 'text-[#23a559]' : 'text-[#80848e]'
                                }`}
                              />
                              <span className="truncate">{channel.name}</span>
                            </div>
                            {isThisConnected && (
                              <span className="text-[10px] font-semibold bg-[#23a559]/20 text-[#23a559] px-1.5 py-0.5 rounded">
                                Connected
                              </span>
                            )}
                          </button>

                          {channelParticipants.length > 0 && (
                            <div className="ml-5 mt-0.5 space-y-0.5 pb-1">
                              {channelParticipants.map(participant => (
                                <div
                                  key={participant.socketId}
                                  className="flex items-center justify-between px-2 py-1 rounded text-xs text-[#dbdee1] hover:bg-[#35373c]/40"
                                >
                                  <div className="flex items-center gap-2 truncate">
                                    <img
                                      src={
                                        participant.user.avatar ||
                                        'https://api.dicebear.com/7.x/bottts/svg?seed=default'
                                      }
                                      alt={participant.user.displayName}
                                      className="w-4 h-4 rounded-full object-cover shrink-0"
                                    />
                                    <span className="truncate text-xs text-[#dbdee1] font-medium">
                                      {participant.user.displayName || participant.user.username}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 text-[#949ba4]">
                                    {participant.isMuted && (
                                      <MicOff className="w-3 h-3 text-[#f23f43]" />
                                    )}
                                    {participant.isDeafened && (
                                      <Headphones className="w-3 h-3 text-[#f23f43]" />
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Real Discord Voice Connected Panel */}
      {isVoiceConnected && (
        <div className="bg-[#232428] border-t border-[#1e1f22] px-3 py-2 flex items-center justify-between select-none shrink-0">
          <div className="flex items-center gap-2 truncate">
            <div
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                rtcStatus === 'connected'
                  ? 'bg-[#23a559]'
                  : rtcStatus === 'failed'
                  ? 'bg-[#f23f43]'
                  : 'bg-[#f0b232]'
              }`}
            />
            <div className="flex flex-col truncate">
              <span
                className={`text-[12px] font-bold leading-tight flex items-center gap-1 truncate ${
                  rtcStatus === 'connected'
                    ? 'text-[#23a559]'
                    : rtcStatus === 'failed'
                    ? 'text-[#f23f43]'
                    : 'text-[#f0b232]'
                }`}
              >
                <Radio className="w-3 h-3 inline shrink-0" />
                {rtcStatus === 'connected'
                  ? 'RTC Peer Connected'
                  : rtcStatus === 'failed'
                  ? 'Peer Failed'
                  : 'Signaling Connected'}
              </span>
              <span className="text-[11px] text-[#949ba4] leading-tight truncate">
                {connectedVoiceChannelName} / {connectedVoiceServerName}
              </span>
            </div>
          </div>
          <button
            onClick={() => leaveVoice()}
            title="Disconnect"
            className="p-1.5 rounded hover:bg-[#f23f43]/20 text-[#949ba4] hover:text-[#f23f43] transition-colors cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Channel Right-Click Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 bg-[#111214] border border-[#202225] rounded-md p-1.5 shadow-2xl w-44 text-xs text-[#dbdee1]"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={() => {
              markChannelAsRead(contextMenu.channel.id, server?.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#5865f2] hover:text-white transition-colors cursor-pointer"
          >
            Mark Channel Read
          </button>
          <button
            onClick={() => {
              const link = `${window.location.origin}/channels/${contextMenu.channel.serverId}/${contextMenu.channel.id}`;
              navigator.clipboard?.writeText(link).catch(() => {});
              setContextMenu(null);
            }}
            className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#35373c] transition-colors cursor-pointer"
          >
            Copy Channel Link
          </button>
        </div>
      )}

      {/* User Account Controls Bar at Bottom */}
      <div className="h-[53px] bg-[#232428] px-2 flex items-center justify-between select-none shrink-0 border-t border-[#1e1f22]/60">
        <div
          onClick={() => openModal('settings')}
          className="flex items-center gap-2 p-1 rounded hover:bg-[#35373c]/60 cursor-pointer max-w-[125px] truncate"
        >
          <div className="relative w-8 h-8 rounded-full shrink-0">
            <img
              src={user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=default'}
              alt={user?.displayName || 'User'}
              className="w-full h-full rounded-full object-cover"
            />
            {renderStatusDot(user?.status, 'border-[#232428]')}
          </div>
          <div className="flex flex-col truncate">
            <span className="text-xs font-semibold text-[#f2f3f5] leading-tight truncate">
              {user?.displayName || user?.username}
            </span>
            <span className="text-[11px] text-[#949ba4] leading-tight truncate">
              {user?.customStatus || `@${user?.username}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-0.5 text-[#b5bac1]">
          <button
            onClick={() => toggleMute()}
            title={isVoiceMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors cursor-pointer"
          >
            {isVoiceMuted ? <MicOff className="w-4 h-4 text-[#f23f43]" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            onClick={() => toggleDeafen()}
            title={isVoiceDeafened ? 'Undeafen Audio' : 'Deafen Audio'}
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors cursor-pointer"
          >
            <Headphones className={`w-4 h-4 ${isVoiceDeafened ? 'text-[#f23f43]' : ''}`} />
          </button>
          <button
            onClick={() => openModal('settings')}
            title="User Settings"
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
