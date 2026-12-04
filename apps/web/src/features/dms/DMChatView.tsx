import React, { useEffect, useRef, useState } from 'react';
import { DirectConversation } from '@discord-clone/shared';
import { useChatStore } from '../../stores/chatStore';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { getSocket } from '../../services/socket';
import { MessageItem } from '../chat/MessageItem';
import { MessageComposer } from '../chat/MessageComposer';
import { SearchHeaderInput } from '../search/SearchHeaderInput';
import { computeMessagePresentation } from '../chat/ChatArea';
import { AtSign, Users } from 'lucide-react';

interface DMChatViewProps {
  dm: DirectConversation & { otherParticipant?: any };
}

export const DMChatView: React.FC<DMChatViewProps> = ({ dm }) => {
  const { user: currentUser } = useAuthStore();
  const { setProfilePopover } = useUIStore();
  const { messages, fetchDMMessages, sendDMMessage } = useChatStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showGroupMembers, setShowGroupMembers] = useState(dm.isGroup);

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
  }, [messages.length, dm.id]);

  const recipient =
    dm.otherParticipant ||
    dm.participants?.find(p => p.userId !== currentUser?.id)?.user ||
    null;

  const groupTitle =
    dm.name ||
    dm.participants
      ?.filter(p => p.userId !== currentUser?.id)
      .map(p => p.user.displayName.split(' ')[0])
      .join(', ') ||
    'Group Conversation';

  const headerTitle = dm.isGroup ? groupTitle : recipient?.displayName || 'Direct Message';
  const presented = computeMessagePresentation(messages);

  return (
    <div className="flex-1 h-full flex min-w-0 bg-[#313338]">
      <div className="flex-1 h-full flex flex-col min-w-0">
        {/* Header */}
        <header className="h-12 px-4 border-b border-[#202225]/60 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5 truncate">
            {dm.isGroup ? (
              <div className="w-6 h-6 rounded-full bg-[#5865f2] flex items-center justify-center text-white shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
            ) : (
              <AtSign className="w-5 h-5 text-[#80848e] shrink-0" />
            )}

            <button
              onClick={() => !dm.isGroup && recipient && setProfilePopover({ user: recipient })}
              className={`font-semibold text-white text-base truncate ${
                !dm.isGroup ? 'hover:underline cursor-pointer' : ''
              }`}
            >
              {headerTitle}
            </button>

            {!dm.isGroup && recipient?.status && (
              <span
                title={recipient.status}
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  recipient.status === 'online'
                    ? 'bg-[#23a559]'
                    : recipient.status === 'idle'
                    ? 'bg-[#f0b232]'
                    : recipient.status === 'dnd'
                    ? 'bg-[#f23f43]'
                    : 'bg-[#80848e]'
                }`}
              />
            )}

            {!dm.isGroup && recipient?.customStatus && (
              <>
                <div className="w-[1px] h-4 bg-[#4e5058] mx-0.5 shrink-0 hidden sm:block" />
                <span className="text-xs text-[#949ba4] truncate hidden sm:block">
                  {recipient.customStatus}
                </span>
              </>
            )}

            {dm.isGroup && (
              <span className="text-xs bg-[#2b2d31] text-[#b5bac1] px-2 py-0.5 rounded-full">
                {dm.participants?.length || 0} Members
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <SearchHeaderInput />
            {dm.isGroup && (
              <button
                onClick={() => setShowGroupMembers(v => !v)}
                title="Toggle Group Members"
                className={`p-1.5 rounded hover:bg-[#35373c] transition-colors ${
                  showGroupMembers ? 'text-white' : 'text-[#949ba4]'
                }`}
              >
                <Users className="w-5 h-5" />
              </button>
            )}
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-1 py-4">
          <div className="px-4 py-6 mb-4 border-b border-[#3f4147]/40">
            {dm.isGroup ? (
              <div className="w-16 h-16 rounded-full bg-[#5865f2] flex items-center justify-center text-white mb-3">
                <Users className="w-8 h-8" />
              </div>
            ) : (
              <button
                onClick={() => recipient && setProfilePopover({ user: recipient })}
                className="w-20 h-20 rounded-full overflow-hidden mb-3 cursor-pointer hover:opacity-90 transition-opacity"
              >
                <img
                  src={recipient?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                  alt={recipient?.displayName}
                  className="w-full h-full object-cover"
                />
              </button>
            )}

            <h1 className="text-3xl font-bold text-white mb-1">{headerTitle}</h1>
            <p className="text-sm text-[#b5bac1]">
              {dm.isGroup
                ? `Welcome to the beginning of the ${headerTitle} group conversation.`
                : `This is the beginning of your direct message history with @${recipient?.username || 'user'}.`}
            </p>
          </div>

          {presented.map(({ msg, isGrouped, dateDivider }) => (
            <MessageItem
              key={msg.id}
              message={msg}
              isGrouped={isGrouped}
              dateDivider={dateDivider}
            />
          ))}

          <div ref={messagesEndRef} />
        </div>

        <MessageComposer
          placeholder={dm.isGroup ? `Message ${headerTitle}` : `Message @${recipient?.displayName || 'User'}`}
          onSendMessage={(content, replyToId, attachmentIds) =>
            sendDMMessage(dm.id, content, replyToId, attachmentIds)
          }
          allowPoll={false}
        />
      </div>

      {/* Group DM Members Drawer */}
      {dm.isGroup && showGroupMembers && (
        <aside className="w-[220px] h-full bg-[#2b2d31] border-l border-[#202225]/40 p-3 overflow-y-auto shrink-0 hidden md:block">
          <h3 className="text-[11px] font-bold uppercase text-[#949ba4] tracking-wider mb-2 px-1">
            MEMBERS — {dm.participants?.length || 0}
          </h3>
          <div className="space-y-1">
            {dm.participants?.map(p => (
              <button
                key={p.id}
                onClick={() => setProfilePopover({ user: p.user })}
                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-[#35373c]/60 text-left transition-colors"
              >
                <div className="relative w-8 h-8 rounded-full shrink-0">
                  <img
                    src={p.user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                    alt={p.user.displayName}
                    className="w-full h-full rounded-full object-cover"
                  />
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#2b2d31] ${
                      p.user.status === 'online'
                        ? 'bg-[#23a559]'
                        : p.user.status === 'idle'
                        ? 'bg-[#f0b232]'
                        : p.user.status === 'dnd'
                        ? 'bg-[#f23f43]'
                        : 'bg-[#80848e]'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#dbdee1] truncate">{p.user.displayName}</div>
                  {p.user.customStatus && (
                    <div className="text-[11px] text-[#949ba4] truncate">{p.user.customStatus}</div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
};
