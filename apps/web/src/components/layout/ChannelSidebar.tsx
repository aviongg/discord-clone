import React, { useState } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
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
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);

  const toggleCategory = (catName: string) => {
    setCollapsedCategories(prev => ({ ...prev, [catName]: !prev[catName] }));
  };

  const textChannels = channels.filter(c => c.type === 'TEXT');
  const voiceChannels = channels.filter(c => c.type === 'VOICE');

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
                return (
                  <button
                    key={channel.id}
                    onClick={() => onSelectChannel(channel)}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors group ${
                      isSelected
                        ? 'bg-[#404249] text-white font-medium'
                        : 'text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1]'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Hash className="w-4 h-4 shrink-0 text-[#80848e]" />
                      <span className="truncate">{channel.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Voice Channels Section (Simulation) */}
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
              <div className="space-y-0.5">
                {voiceChannels.map(channel => (
                  <div
                    key={channel.id}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm text-[#949ba4] hover:bg-[#35373c]/50 hover:text-[#dbdee1] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Volume2 className="w-4 h-4 shrink-0 text-[#80848e]" />
                      <span className="truncate">{channel.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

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
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors"
          >
            {isMuted ? <MicOff className="w-4 h-4 text-[#f23f43]" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setIsDeafened(!isDeafened)}
            title={isDeafened ? 'Undeafen' : 'Deafen'}
            className="p-1.5 rounded hover:bg-[#35373c] hover:text-[#dbdee1] transition-colors"
          >
            <Headphones className={`w-4 h-4 ${isDeafened ? 'text-[#f23f43]' : ''}`} />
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
