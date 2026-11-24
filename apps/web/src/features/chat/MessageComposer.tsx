import React, { useState, useRef } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { getSocket } from '../../services/socket';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { PlusCircle, Smile, Send, X, BarChart2 } from 'lucide-react';

interface MessageComposerProps {
  placeholder: string;
  onSendMessage: (content: string, replyToId?: string | null) => Promise<void>;
  channelId?: string;
}

export const MessageComposer: React.FC<MessageComposerProps> = ({
  placeholder,
  onSendMessage,
  channelId,
}) => {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { replyingToMessage, setReplyingTo, openModal } = useUIStore();
  const { user } = useAuthStore();

  const handleTyping = () => {
    if (!channelId) return;
    const socket = getSocket();
    socket.emit(SOCKET_EVENTS.TYPING_START, { channelId });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit(SOCKET_EVENTS.TYPING_STOP, { channelId });
    }, 2500);
  };

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const trimmed = content.trim();
      if (!trimmed || isSubmitting) return;

      setIsSubmitting(true);
      try {
        await onSendMessage(trimmed, replyingToMessage?.id);
        setContent('');
        setReplyingTo(null);

        if (channelId) {
          getSocket().emit(SOCKET_EVENTS.TYPING_STOP, { channelId });
        }
      } catch (err) {
        console.error('Failed to send message:', err);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="px-4 pb-4 select-none">
      {/* Reply Banner */}
      {replyingToMessage && (
        <div className="bg-[#2b2d31] rounded-t-lg px-3 py-1.5 flex items-center justify-between text-xs text-[#b5bac1] border-b border-[#35373c]">
          <span className="truncate">
            Replying to <strong className="text-white">@{replyingToMessage.senderName}</strong>:{' '}
            <span className="italic">{replyingToMessage.content}</span>
          </span>
          <button
            onClick={() => setReplyingTo(null)}
            className="p-1 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Composer Box */}
      <div
        className={`bg-[#383a40] flex items-center px-4 py-2.5 ${
          replyingToMessage ? 'rounded-b-lg' : 'rounded-lg'
        }`}
      >
        <button
          onClick={() => openModal('createPoll')}
          title="Create a Poll"
          className="text-[#b5bac1] hover:text-[#5865f2] mr-3 shrink-0 transition-colors"
        >
          <BarChart2 className="w-5 h-5" />
        </button>

        <textarea
          rows={1}
          value={content}
          onChange={e => {
            setContent(e.target.value);
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent text-[#f2f3f5] text-sm placeholder-[#80848e] outline-none resize-none overflow-hidden max-h-32"
        />

        <div className="flex items-center gap-2 ml-3 shrink-0 text-[#b5bac1]">
          <button
            onClick={() => setContent(prev => prev + ' 😊')}
            title="Add Emoji"
            className="hover:text-white transition-colors"
          >
            <Smile className="w-5 h-5" />
          </button>
          <button
            onClick={async () => {
              const trimmed = content.trim();
              if (!trimmed || isSubmitting) return;
              setIsSubmitting(true);
              try {
                await onSendMessage(trimmed, replyingToMessage?.id);
                setContent('');
                setReplyingTo(null);
              } finally {
                setIsSubmitting(false);
              }
            }}
            disabled={!content.trim() || isSubmitting}
            title="Send Message"
            className="p-1 rounded bg-[#5865f2] text-white hover:bg-[#4752c4] disabled:opacity-40 disabled:hover:bg-[#5865f2] transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
