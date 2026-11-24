import React, { useEffect, useRef } from 'react';
import { useChatStore } from '../../stores/chatStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { getSocket } from '../../services/socket';
import { MessageItem } from '../chat/MessageItem';
import { MessageComposer } from '../chat/MessageComposer';
import { SearchHeaderInput } from '../search/SearchHeaderInput';
import { AtSign, Users } from 'lucide-react';

interface DMChatViewProps {
  dm: any;
}

export const DMChatView: React.FC<DMChatViewProps> = ({ dm }) => {
  const { messages, fetchDMMessages, sendDMMessage } = useChatStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchDMMessages(dm.id);
    useNotificationStore.getState().markDMAsRead(dm.id);
    const socket = getSocket();
    socket.emit('dm:join', dm.id);
    return () => {
      socket.emit('dm:leave', dm.id);
    };
  }, [dm.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const recipient = dm.otherParticipant;

  return (
    <div className="flex-1 h-full flex flex-col bg-[#313338] min-w-0">
      {/* Header */}
      <header className="h-12 px-4 border-b border-[#202225]/60 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-2 truncate">
          <AtSign className="w-5 h-5 text-[#80848e] shrink-0" />
          <h2 className="font-semibold text-white text-base truncate">
            {recipient?.displayName || 'Direct Message'}
          </h2>
          {recipient?.status && (
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                recipient.status === 'online'
                  ? 'bg-[#23a559]'
                  : recipient.status === 'idle'
                  ? 'bg-[#f0b232]'
                  : 'bg-[#80848e]'
              }`}
            />
          )}
        </div>
        <div className="flex items-center gap-3">
          <SearchHeaderInput />
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-1 py-4 space-y-1">
        <div className="px-4 py-8 mb-4 border-b border-[#35373c]/40">
          <div className="w-16 h-16 rounded-full overflow-hidden mb-3">
            <img
              src={recipient?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
              alt={recipient?.displayName}
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-3xl font-bold text-white mb-1">
            {recipient?.displayName}
          </h1>
          <p className="text-sm text-[#949ba4]">
            This is the beginning of your direct message history with{' '}
            <strong>@{recipient?.username}</strong>.
          </p>
        </div>

        {messages.map(msg => (
          <MessageItem key={msg.id} message={msg} />
        ))}

        <div ref={messagesEndRef} />
      </div>

      <MessageComposer
        placeholder={`Message @${recipient?.displayName || 'User'}`}
        onSendMessage={(content, replyToId, attachmentIds) => sendDMMessage(dm.id, content, replyToId, attachmentIds)}
      />
    </div>
  );
};
