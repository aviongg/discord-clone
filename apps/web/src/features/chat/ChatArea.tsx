import React, { useEffect, useRef } from 'react';
import { Channel, SOCKET_EVENTS } from '@discord-clone/shared';
import { useChatStore } from '../../stores/chatStore';
import { useUIStore } from '../../stores/uiStore';
import { getSocket } from '../../services/socket';
import { MessageItem } from './MessageItem';
import { MessageComposer } from './MessageComposer';
import { SearchHeaderInput } from '../search/SearchHeaderInput';
import {
  Hash,
  Sparkles,
  Users,
  Search,
  Bell,
  Pin,
  HelpCircle,
} from 'lucide-react';

interface ChatAreaProps {
  channel: Channel;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ channel }) => {
  const { messages, isLoading, fetchMessages, sendMessage, typingUsers } = useChatStore();
  const { toggleMembersSidebar, showMembersSidebar, openModal } = useUIStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMessages(channel.id);
    const socket = getSocket();
    socket.emit(SOCKET_EVENTS.JOIN_CHANNEL, channel.id);
    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_CHANNEL, channel.id);
    };
  }, [channel.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const channelTyping = typingUsers.filter(t => t.channelId === channel.id);

  return (
    <div className="flex-1 h-full flex flex-col bg-[#313338] min-w-0">
      {/* Channel Header */}
      <header className="h-12 px-4 border-b border-[#202225]/60 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-2 truncate">
          <Hash className="w-6 h-6 text-[#80848e] shrink-0" />
          <h2 className="font-semibold text-white text-base truncate">{channel.name}</h2>
          {channel.topic && (
            <>
              <div className="w-[1px] h-4 bg-[#4e5058] mx-1 shrink-0" />
              <p className="text-xs text-[#949ba4] truncate max-w-md">{channel.topic}</p>
            </>
          )}
        </div>

        {/* Header Right Action Toolbar */}
        <div className="flex items-center gap-3 text-[#b5bac1] shrink-0">
          {/* Universal Message Search */}
          <SearchHeaderInput serverId={channel.serverId} channelId={channel.id} />

          {/* AI Chat Assistant Summary Trigger */}
          <button
            onClick={() => openModal('aiSummary')}
            title="Summarize with AI Chat Assistant"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#5865f2]/15 hover:bg-[#5865f2] text-[#5865f2] hover:text-white transition-all text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Summary</span>
          </button>

          {/* Members Sidebar Toggle */}
          <button
            onClick={toggleMembersSidebar}
            title={showMembersSidebar ? 'Hide Member List' : 'Show Member List'}
            className={`p-1.5 rounded hover:bg-[#35373c] transition-colors ${
              showMembersSidebar ? 'text-white' : 'text-[#949ba4]'
            }`}
          >
            <Users className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-1 py-4 space-y-1">
        {/* Channel Welcome Banner */}
        <div className="px-4 py-8 mb-4 border-b border-[#35373c]/40">
          <div className="w-16 h-16 rounded-full bg-[#35373c] flex items-center justify-center text-white mb-3">
            <Hash className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-1">Welcome to #{channel.name}!</h1>
          <p className="text-sm text-[#949ba4]">
            This is the start of the #{channel.name} channel. Send a message or create an anonymous poll!
          </p>
        </div>

        {/* Message Rows */}
        {messages.map(msg => (
          <MessageItem key={msg.id} message={msg} />
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicators */}
      {channelTyping.length > 0 && (
        <div className="px-4 py-0.5 text-xs text-[#b5bac1] italic flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-[#5865f2] rounded-full animate-bounce" />
          <span>
            {channelTyping.map(t => t.user.displayName).join(', ')}{' '}
            {channelTyping.length === 1 ? 'is' : 'are'} typing...
          </span>
        </div>
      )}

      {/* Bottom Message Input Composer */}
      <MessageComposer
        placeholder={`Message #${channel.name}`}
        onSendMessage={(content, replyToId, attachmentIds) => sendMessage(channel.id, content, replyToId, attachmentIds)}
        channelId={channel.id}
      />
    </div>
  );
};
