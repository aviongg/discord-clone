import React, { useState } from 'react';
import { Message } from '@discord-clone/shared';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { useChatStore } from '../../stores/chatStore';
import { PollCard } from '../polls/PollCard';
import {
  Smile,
  Reply,
  Languages,
  Trash2,
  Edit2,
  Check,
  X,
  Globe,
} from 'lucide-react';

interface MessageItemProps {
  message: Message;
}

const COMMON_EMOJIS = ['👍', '❤️', '🔥', '😂', '🎉', '🚀'];

export const MessageItem: React.FC<MessageItemProps> = ({ message }) => {
  const { user } = useAuthStore();
  const { setReplyingTo, preferredLanguage } = useUIStore();
  const { toggleReaction, translateMessage, translations } = useChatStore();

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const isAuthor = user?.id === message.senderId;
  const translation = translations[message.id];

  const handleTranslate = async (lang: string) => {
    setIsTranslating(true);
    try {
      await translateMessage(message.id, lang);
    } catch (_) {}
    setIsTranslating(false);
  };

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="relative group flex flex-col px-4 py-1 hover:bg-[#2e3035] transition-colors rounded">
      {/* Reply Reference Preview */}
      {message.replyTo && (
        <div className="flex items-center gap-1.5 text-xs text-[#b5bac1] mb-1 ml-9 pl-2 border-l-2 border-[#4e5058]">
          <span className="font-semibold text-[#dbdee1]">
            @{message.replyTo.sender.displayName}
          </span>
          <span className="truncate max-w-md">{message.replyTo.content}</span>
        </div>
      )}

      <div className="flex items-start gap-4">
        {/* User Avatar */}
        <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 mt-0.5">
          <img
            src={message.sender.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
            alt={message.sender.displayName}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Message Content Area */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-sm text-[#f2f3f5] hover:underline cursor-pointer">
              {message.sender.displayName || message.sender.username}
            </span>
            <span className="text-[11px] text-[#949ba4]">{formattedTime}</span>
            {message.isEdited && (
              <span className="text-[10px] text-[#949ba4]">(edited)</span>
            )}
          </div>

          {/* Text Content */}
          <div className="text-sm text-[#dbdee1] leading-relaxed break-words whitespace-pre-wrap mt-0.5">
            {translation && !showOriginal ? (
              <div className="bg-[#2b2d31] p-2 rounded border border-[#35373c] my-1">
                <div className="flex items-center justify-between text-xs text-[#949ba4] mb-1 pb-1 border-b border-[#35373c]">
                  <span className="flex items-center gap-1 text-[#5865f2] font-semibold">
                    <Globe className="w-3.5 h-3.5" />
                    Translated ({translation.targetLanguage.toUpperCase()})
                    {translation.fromCache && ' • cached'}
                  </span>
                  <button
                    onClick={() => setShowOriginal(true)}
                    className="hover:underline text-[11px] text-[#b5bac1]"
                  >
                    Show Original
                  </button>
                </div>
                <p className="text-[#f2f3f5]">{translation.translatedText}</p>
              </div>
            ) : (
              <div>
                {message.content}
                {translation && showOriginal && (
                  <button
                    onClick={() => setShowOriginal(false)}
                    className="ml-2 text-xs text-[#5865f2] hover:underline"
                  >
                    (Show Translated)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Attached Poll */}
          {message.poll && <PollCard poll={message.poll} />}

          {/* Reaction Pills */}
          {message.reactions && message.reactions.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {Object.entries(
                message.reactions.reduce<Record<string, { count: number; users: string[] }>>(
                  (acc, r) => {
                    if (!acc[r.emoji]) acc[r.emoji] = { count: 0, users: [] };
                    acc[r.emoji].count += 1;
                    acc[r.emoji].users.push(r.userId);
                    return acc;
                  },
                  {}
                )
              ).map(([emoji, data]) => {
                const hasReacted = user && data.users.includes(user.id);
                return (
                  <button
                    key={emoji}
                    onClick={() => toggleReaction(message.id, emoji)}
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs border transition-colors ${
                      hasReacted
                        ? 'bg-[#3c4270] border-[#5865f2] text-white'
                        : 'bg-[#2b2d31] border-transparent hover:bg-[#35373c] text-[#b5bac1]'
                    }`}
                  >
                    <span>{emoji}</span>
                    <span className="font-semibold">{data.count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Message Hover Toolbar */}
      <div className="absolute right-4 -top-3.5 hidden group-hover:flex items-center bg-[#313338] border border-[#202225] rounded shadow-md z-10 overflow-hidden divide-x divide-[#202225]">
        {/* Quick Reactions */}
        <div className="flex items-center">
          {COMMON_EMOJIS.slice(0, 3).map(emoji => (
            <button
              key={emoji}
              onClick={() => toggleReaction(message.id, emoji)}
              className="p-1.5 hover:bg-[#35373c] text-sm transition-colors"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Translate Button */}
        <button
          onClick={() => handleTranslate(preferredLanguage)}
          title={`Translate to ${preferredLanguage.toUpperCase()}`}
          disabled={isTranslating}
          className="p-1.5 hover:bg-[#35373c] text-[#b5bac1] hover:text-[#5865f2] transition-colors"
        >
          <Languages className="w-4 h-4" />
        </button>

        {/* Reply Button */}
        <button
          onClick={() =>
            setReplyingTo({
              id: message.id,
              senderName: message.sender.displayName || message.sender.username,
              content: message.content,
            })
          }
          title="Reply"
          className="p-1.5 hover:bg-[#35373c] text-[#b5bac1] hover:text-white transition-colors"
        >
          <Reply className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
