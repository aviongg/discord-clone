import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { useVoiceStore } from '../../stores/voiceStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { Server, Channel, FocusRoom } from '@discord-clone/shared';
import {
  Hash,
  Volume2,
  Timer,
  ChevronDown,
  UserPlus,
  Plus,
  Settings,
  Mic,
  MicOff,
  Headphones,
  Sparkles,
  MessageSquareQuote,
  Lightbulb,
  PhoneOff,
  Radio,
  Search,
} from 'lucide-react';

interface ChannelSidebarProps {
  server: Server | null;
  channels: Channel[];
  focusRooms: FocusRoom[];
  onSelectChannel: (channel: Channel) => void;
  onSelectFocusRoom: (room: FocusRoom) => void;
}

export const ChannelSidebar: React.FC<ChannelSidebarProps> = ({
  server,
  channels,
  focusRooms,
  onSelectChannel,
  onSelectFocusRoom,
}) => {
  const { user } = useAuthStore();
  const {
    currentChannelId,
    activeFocusRoomId,
    openModal,
  } = useUIStore();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [channelFilter, setChannelFilter] = useState('');

  const {
    isConnected: isVoiceConnected,
    isConnecting: isVoiceConnecting,
    channelId: connectedVoiceChannelId,
    channelName: connectedVoiceChannelName,
    serverName: connectedVoiceServerName,
    serverVoiceUsers,
    isMuted: isVoiceMuted,
    isDeafened: isVoiceDeafened,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleDeafen,
    fetchChannelParticipants,
    initVoiceSocketListeners,
  } = useVoiceStore();

  const { channelUnreads, markChannelAsRead } = useNotificationStore();

  const toggleCategory = (catName: string) => {
    setCollapsedCategories(prev => ({ ...prev, [catName]: !prev[catName] }));
  };

  const textChannels = channels
    .filter(c => c.type === 'TEXT')
    .filter(c => c.name.toLowerCase().includes(channelFilter.toLowerCase()));
  const voiceChannels = channels
    .filter(c => c.type === 'VOICE')
    .filter(c => c.name.toLowerCase().includes(channelFilter.toLowerCase()));

  useEffect(() => {
    initVoiceSocketListeners();
    voiceChannels.forEach(c => {
      fetchChannelParticipants(c.id);
    });
  }, [server?.id, channels.length]);

  return (
    <div className="w-[240px] h-full bg-[#2b2d31] flex flex-col select-none shrink-0 z-10 border-r border-[#202225]/40">
      {/* Server Header Dropdown */}
      <div className="relative">
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="w-full h-12 px-4 flex items-center justify-between font-semibold text-[#f2f3f5] text-sm border-b border-[#202225]/60 hover:bg-[#35373c]/50 transition-colors"
        >
          <span className="truncate">{server ? server.name : 'Direct Messages'}</span>
          <ChevronDown
            className={`w-4 h-4 text-[#949ba4] transition-transform duration-200 ${
              isMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Dropdown Menu */}
        {isMenuOpen && server && (
          <div className="absolute top-14 left-2 right-2 bg-[#111214] rounded-md p-1.5 shadow-xl z-50 text-sm font-medium text-[#949ba4] flex flex-col gap-0.5 border border-[#202225]">
            <button
              onClick={() => {
                setIsMenuOpen(false);
                openModal('createPoll');
              }}
              className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-[#5865f2] hover:text-white transition-colors text-left"
            >
              <span>Create Poll</span>
              <span className="text-xs">📊</span>
            </button>
            <button
              onClick={() => {
                setIsMenuOpen(false);
                openModal('suggestions');
              }}
              className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-[#5865f2] hover:text-white transition-colors text-left"
            >
              <span>Server Suggestions</span>
              <Lightbulb className="w-4 h-4" />
            </button>
            <div className="h-[1px] bg-[#35373c] my-1" />
            <button
              onClick={() => {
                setIsMenuOpen(false);
                openModal('settings');
              }}
              className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-[#35373c] hover:text-[#f2f3f5] transition-colors text-left"
            >
              <span>Server Settings</span>
              <Settings className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Quick Channel Filter Search */}
      <div className="px-2 pt-2 pb-1">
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

      {/* Channel Categories & Channels List */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {/* Collaborative Focus Rooms Section */}
        {focusRooms.length > 0 && (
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
              <span className="text-[10px] bg-[#5865f2]/20 text-[#5865f2] px-1.5 py-0.2 rounded-full font-semibold">
                POMODORO
              </span>
            </div>

            {!collapsedCategories['FOCUS ROOMS'] && (
              <div className="space-y-0.5">
                {focusRooms.map(room => {
                  const isSelected = activeFocusRoomId === room.id;
                  const isRunning = room.phase !== 'IDLE' && !room.isPaused;
                  return (
                    <button
                      key={room.id}
                      onClick={() => onSelectFocusRoom(room)}
                      className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors group ${
                        isSelected
                          ? 'bg-[#404249] text-white font-medium'
                          : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Timer
                          className={`w-4 h-4 shrink-0 ${
                            isRunning ? 'text-[#23a559] animate-pulse' : 'text-[#949ba4]'
                          }`}
                        />
                        <span className="truncate">{room.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono px-1 py-0.5 rounded bg-[#1e1f22] text-[#dbdee1]">
                          {Math.floor(room.remainingSeconds / 60)}:
                          {(room.remainingSeconds % 60).toString().padStart(2, '0')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Text Channels Section */}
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
            <button
              onClick={e => {
                e.stopPropagation();
                openModal('createPoll');
              }}
              title="Create Poll"
              className="hover:text-white"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {!collapsedCategories['TEXT CHANNELS'] && (
            <div className="space-y-0.5">
              {textChannels.map(channel => {
                const isSelected = currentChannelId === channel.id && !activeFocusRoomId;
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
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors group ${
                      isSelected
                        ? 'bg-[#404249] text-white font-medium'
                        : hasUnread
                        ? 'text-white font-semibold hover:bg-[#35373c]/50'
                        : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Hash className={`w-4 h-4 shrink-0 ${hasUnread ? 'text-white' : 'text-[#80848e]'}`} />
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
                  const channelParticipants = serverVoiceUsers[channel.id] || [];

                  return (
                    <div key={channel.id} className="flex flex-col">
                      <div
                        onClick={() => {
                          if (isThisConnected) {
                            leaveVoice();
                          } else {
                            joinVoice(channel, { id: server?.id || '', name: server?.name || 'Server' });
                          }
                        }}
                        className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors cursor-pointer group ${
                          isThisConnected
                            ? 'bg-[#35373c] text-[#23a559] font-medium'
                            : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Volume2 className={`w-4 h-4 shrink-0 ${isThisConnected ? 'text-[#23a559]' : 'text-[#80848e]'}`} />
                          <span className="truncate">{channel.name}</span>
                        </div>
                        {isThisConnected && (
                          <span className="text-[10px] font-semibold bg-[#23a559]/20 text-[#23a559] px-1.5 py-0.5 rounded">
                            Connected
                          </span>
                        )}
                      </div>

                      {/* Connected Participants List */}
                      {channelParticipants.length > 0 && (
                        <div className="ml-5 mt-0.5 space-y-0.5 pb-1">
                          {channelParticipants.map(participant => (
                            <div
                              key={participant.socketId}
                              className="flex items-center justify-between px-2 py-1 rounded text-xs text-[#dbdee1] hover:bg-[#35373c]/40"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <img
                                  src={participant.user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=default'}
                                  alt={participant.user.displayName}
                                  className="w-4 h-4 rounded-full object-cover shrink-0"
                                />
                                <span className="truncate text-xs text-[#dbdee1] font-medium">
                                  {participant.user.displayName || participant.user.username}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-[#949ba4]">
                                {participant.isMuted && <MicOff className="w-3 h-3 text-[#f23f43]" />}
                                {participant.isDeafened && <Headphones className="w-3 h-3 text-[#f23f43]" />}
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

      {/* Real Discord Voice Connected Panel */}
      {isVoiceConnected && (
        <div className="bg-[#111214] border-t border-[#202225] px-3 py-2 flex items-center justify-between select-none">
          <div className="flex items-center gap-2.5 truncate">
            <div className="w-2.5 h-2.5 rounded-full bg-[#23a559] animate-pulse shrink-0" />
            <div className="flex flex-col truncate">
              <span className="text-[12px] font-bold text-[#23a559] leading-tight flex items-center gap-1 truncate">
                <Radio className="w-3 h-3 inline shrink-0" />
                Voice Connected
              </span>
              <span className="text-[11px] text-[#949ba4] leading-tight truncate">
                {connectedVoiceChannelName} / {connectedVoiceServerName}
              </span>
            </div>
          </div>
          <button
            onClick={() => leaveVoice()}
            title="Disconnect"
            className="p-1.5 rounded hover:bg-[#f23f43]/20 text-[#949ba4] hover:text-[#f23f43] transition-colors"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* User Account Controls Bar at Bottom */}
      <div className="h-[53px] bg-[#232428] px-2 flex items-center justify-between select-none">
        <div
          onClick={() => openModal('settings')}
          className="flex items-center gap-2 p-1 rounded hover:bg-[#35373c]/60 cursor-pointer max-w-[125px] truncate"
        >
          <div className="relative w-8 h-8 rounded-full overflow-hidden shrink-0">
            <img
              src={user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=default'}
              alt={user?.displayName || 'User'}
              className="w-full h-full object-cover"
            />
            {/* Status dot */}
            <span
              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#232428] ${
                user?.status === 'online'
                  ? 'bg-[#23a559]'
                  : user?.status === 'idle'
                  ? 'bg-[#f0b232]'
                  : 'bg-[#f23f43]'
              }`}
            />
          </div>
          <div className="flex flex-col truncate">
            <span className="text-xs font-semibold text-[#f2f3f5] leading-tight truncate">
              {user?.displayName || user?.username}
            </span>
            <span className="text-[11px] text-[#949ba4] leading-tight truncate">
              {user?.customStatus || `#${user?.username}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-0.5 text-[#b5bac1]">
          <button
            onClick={() => toggleMute()}
            title={isVoiceMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors"
          >
            {isVoiceMuted ? <MicOff className="w-4 h-4 text-[#f23f43]" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            onClick={() => toggleDeafen()}
            title={isVoiceDeafened ? 'Undeafen Audio' : 'Deafen Audio'}
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors"
          >
            <Headphones className={`w-4 h-4 ${isVoiceDeafened ? 'text-[#f23f43]' : ''}`} />
          </button>
          <button
            onClick={() => openModal('settings')}
            title="User Settings"
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
