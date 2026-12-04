import React, { useEffect, useRef, useState } from 'react';
import { Channel, Message, SearchMessageResult, SOCKET_EVENTS } from '@discord-clone/shared';
import { useChatStore } from '../../stores/chatStore';
import { useUIStore } from '../../stores/uiStore';
import { getSocket } from '../../services/socket';
import { MessageItem } from './MessageItem';
import { MessageComposer } from './MessageComposer';
import { SearchHeaderInput } from '../search/SearchHeaderInput';
import { Hash, Sparkles, Users } from 'lucide-react';

interface ChatAreaProps {
  channel: Channel;
  onJumpToResult?: (result: SearchMessageResult) => void;
}

export function formatDateDivider(isoDate: string): string {
  const d = new Date(isoDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today.getTime() - msgDay.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function computeMessagePresentation(messages: Message[]) {
  return messages.map((msg, idx) => {
    const prev = idx > 0 ? messages[idx - 1] : null;
    const msgDate = new Date(msg.createdAt);
    const prevDate = prev ? new Date(prev.createdAt) : null;

    const sameDay =
      prevDate !== null &&
      msgDate.getFullYear() === prevDate.getFullYear() &&
      msgDate.getMonth() === prevDate.getMonth() &&
      msgDate.getDate() === prevDate.getDate();

    const dateDivider = !sameDay ? formatDateDivider(msg.createdAt) : null;

    const withinSevenMins =
      prevDate !== null && msgDate.getTime() - prevDate.getTime() < 7 * 60 * 1000;

    const isGrouped =
      Boolean(prev) &&
      sameDay &&
      withinSevenMins &&
      prev!.senderId === msg.senderId &&
      !msg.replyTo;

    return { msg, isGrouped, dateDivider };
  });
}

export const ChatArea: React.FC<ChatAreaProps> = ({ channel, onJumpToResult }) => {
  const { messages, fetchMessages, sendMessage, typingUsers } = useChatStore();
  const { toggleMembersSidebar, showMembersSidebar, openModal } = useUIStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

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
  }, [messages.length, channel.id]);

  const handleSelectSearchMessage = (item: SearchMessageResult) => {
    if (item.channelId === channel.id) {
      const el = document.getElementById(`msg-${item.id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedId(item.id);
        setTimeout(() => setHighlightedId(null), 2500);
      }
    } else {
      onJumpToResult?.(item);
    }
  };

  const channelTyping = typingUsers.filter(t => t.channelId === channel.id);
  const presented = computeMessagePresentation(messages);

  return (
    <div className="flex-1 h-full flex flex-col bg-[#313338] min-w-0">
      {/* Channel Header */}
      <header className="h-12 px-4 border-b border-[#202225]/60 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-2 min-w-0 flex-1 mr-3">
          <Hash className="w-5 h-5 text-[#80848e] shrink-0" />
          <h2 className="font-semibold text-white text-base shrink-0">{channel.name}</h2>
          {channel.topic && (
            <>
              <div className="w-[1px] h-4 bg-[#4e5058] mx-1 shrink-0 hidden sm:block" />
              <p className="text-xs text-[#949ba4] truncate min-w-0 hidden sm:block">{channel.topic}</p>
            </>
          )}
        </div>

        {/* Header Right Action Toolbar */}
        <div className="flex items-center gap-2.5 text-[#b5bac1] shrink-0">
          <SearchHeaderInput
            serverId={channel.serverId}
            channelId={channel.id}
            onSelectMessage={handleSelectSearchMessage}
          />

          <button
            onClick={() => openModal('aiSummary')}
            title="Summarize with AI Chat Assistant"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#5865f2]/15 hover:bg-[#5865f2] text-[#5865f2] hover:text-white transition-all text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Summary</span>
          </button>

          <button
            onClick={toggleMembersSidebar}
            title={showMembersSidebar ? 'Hide Member List' : 'Show Member List'}
            className={`p-1.5 rounded hover:bg-[#35373c] transition-colors cursor-pointer ${
              showMembersSidebar ? 'text-white' : 'text-[#949ba4]'
            }`}
          >
            <Users className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-1 py-4">
        <div className="px-4 py-6 mb-4 border-b border-[#3f4147]/40">
          <div className="w-16 h-16 rounded-full bg-[#41434a] flex items-center justify-center text-white mb-3">
            <Hash className="w-9 h-9" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-1">Welcome to #{channel.name}!</h1>
          <p className="text-sm text-[#b5bac1]">
            This is the start of the #{channel.name} channel.{channel.topic ? ` ${channel.topic}` : ''}
          </p>
        </div>

        {presented.map(({ msg, isGrouped, dateDivider }) => (
          <MessageItem
            key={msg.id}
            message={msg}
            isGrouped={isGrouped}
            dateDivider={dateDivider}
            highlighted={highlightedId === msg.id}
          />
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicators */}
      {channelTyping.length > 0 && (
        <div className="px-4 py-0.5 text-xs text-[#b5bac1] italic flex items-center gap-1.5">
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
        onSendMessage={(content, replyToId, attachmentIds) =>
          sendMessage(channel.id, content, replyToId, attachmentIds)
        }
        channelId={channel.id}
      />
    </div>
  );
};
