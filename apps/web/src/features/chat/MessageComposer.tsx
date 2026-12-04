import React, { useState, useRef } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { getSocket } from '../../services/socket';
import { SOCKET_EVENTS, Attachment } from '@discord-clone/shared';
import {
  Smile,
  Send,
  X,
  BarChart2,
  Paperclip,
  FileText,
  Image as ImageIcon,
  Loader2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

interface PendingUpload {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  previewUrl?: string;
}

interface MessageComposerProps {
  placeholder: string;
  onSendMessage: (content: string, replyToId?: string | null, attachmentIds?: string[]) => Promise<void>;
  channelId?: string;
  dmId?: string;
  allowPoll?: boolean;
  disabled?: boolean;
}

export const MessageComposer: React.FC<MessageComposerProps> = ({
  placeholder,
  onSendMessage,
  channelId,
  dmId,
  allowPoll = true,
  disabled = false,
}) => {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<PendingUpload[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { replyingToMessage, setReplyingTo, openModal } = useUIStore();
  const { user } = useAuthStore();

  const adjustTextareaHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const handleFileUpload = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);

    for (const file of Array.from(files)) {
      try {
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/attachments/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });

        if (!res.ok) {
          const data = await res.json();
          alert(data.error || 'Failed to upload attachment');
          continue;
        }

        const data: Attachment = await res.json();
        const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;

        setPendingAttachments(prev => [
          ...prev,
          {
            id: data.id,
            originalName: data.originalName,
            mimeType: data.mimeType,
            sizeBytes: data.sizeBytes,
            url: data.url,
            previewUrl,
          },
        ]);
      } catch (err: any) {
        console.error('File upload error:', err);
        alert('File upload failed: ' + (err.message || 'Network error'));
      }
    }

    setIsUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTyping = () => {
    const socket = getSocket();
    if (channelId) {
      socket.emit(SOCKET_EVENTS.TYPING_START, { channelId });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit(SOCKET_EVENTS.TYPING_STOP, { channelId });
      }, 2500);
    } else if (dmId) {
      socket.emit('dm:typing:start', { dmId });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('dm:typing:stop', { dmId });
      }, 2500);
    }
  };

  const handleSend = async () => {
    const trimmed = content.trim();
    if ((!trimmed && pendingAttachments.length === 0) || isSubmitting || disabled) return;

    setIsSubmitting(true);
    setSendError(null);
    try {
      const attachmentIds = pendingAttachments.map(a => a.id);
      await onSendMessage(trimmed, replyingToMessage?.id, attachmentIds);
      pendingAttachments.forEach(a => {
        if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
      });
      setContent('');
      setPendingAttachments([]);
      setReplyingTo(null);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }

      if (channelId) {
        getSocket().emit(SOCKET_EVENTS.TYPING_STOP, { channelId });
      } else if (dmId) {
        getSocket().emit('dm:typing:stop', { dmId });
      }
    } catch (err: any) {
      console.error('Failed to send message:', err);
      setSendError(err?.message || 'Message failed to send. Check connection and retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      await handleSend();
    } else if (e.key === 'Escape' && replyingToMessage) {
      setReplyingTo(null);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div
      className={`px-4 pb-4 select-none relative transition-colors ${
        isDragging ? 'opacity-80' : ''
      }`}
      onDragOver={e => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={e => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={e => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files) {
          handleFileUpload(e.dataTransfer.files);
        }
      }}
    >
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain"
        onChange={e => e.target.files && handleFileUpload(e.target.files)}
      />

      {/* Failed Send Retry Banner */}
      {sendError && (
        <div className="bg-[#f23f43]/15 border border-[#f23f43]/40 text-[#f2f3f5] rounded-t-lg px-3 py-1.5 flex items-center justify-between text-xs gap-2">
          <span className="flex items-center gap-1.5 text-[#f23f43] truncate">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{sendError}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleSend}
              disabled={isSubmitting}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#f23f43] hover:bg-[#d63438] text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
            <button
              onClick={() => setSendError(null)}
              className="text-[#b5bac1] hover:text-white cursor-pointer"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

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

      {/* Attachment Previews Banner */}
      {pendingAttachments.length > 0 && (
        <div className="bg-[#2b2d31] px-3 py-2 flex flex-wrap gap-2 border-b border-[#35373c] rounded-t-lg">
          {pendingAttachments.map(att => (
            <div
              key={att.id}
              className="relative flex items-center gap-2 bg-[#1e1f22] p-1.5 pr-2 rounded-md border border-[#35373c] text-xs text-[#dbdee1] group"
            >
              {att.previewUrl ? (
                <img
                  src={att.previewUrl}
                  alt={att.originalName}
                  className="w-8 h-8 rounded object-cover"
                />
              ) : (
                <FileText className="w-6 h-6 text-[#5865f2] shrink-0" />
              )}
              <div className="flex flex-col max-w-[120px] truncate">
                <span className="font-medium truncate">{att.originalName}</span>
                <span className="text-[10px] text-[#949ba4]">{formatFileSize(att.sizeBytes)}</span>
              </div>
              <button
                onClick={() =>
                  setPendingAttachments(prev => {
                    const target = prev.find(p => p.id === att.id);
                    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
                    return prev.filter(p => p.id !== att.id);
                  })
                }
                className="ml-1 text-[#949ba4] hover:text-[#f23f43] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Composer Box */}
      <div
        className={`bg-[#383a40] flex items-center px-4 py-2.5 ${
          replyingToMessage || pendingAttachments.length > 0 || sendError ? 'rounded-b-lg' : 'rounded-lg'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        {/* Attachment Upload Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          title="Attach File or Image"
          disabled={isUploading}
          className="text-[#b5bac1] hover:text-[#5865f2] mr-2 shrink-0 transition-colors disabled:opacity-50"
        >
          {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
        </button>

        {/* Poll Button */}
        {allowPoll && (
          <button
            onClick={() => openModal('createPoll')}
            title="Create a Poll"
            className="text-[#b5bac1] hover:text-[#5865f2] mr-3 shrink-0 transition-colors"
          >
            <BarChart2 className="w-5 h-5" />
          </button>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={content}
          disabled={disabled}
          onChange={e => {
            setContent(e.target.value);
            if (sendError) setSendError(null);
            adjustTextareaHeight();
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent text-[#f2f3f5] text-sm placeholder-[#80848e] outline-none resize-none overflow-y-auto max-h-32 leading-5 disabled:cursor-not-allowed"
        />

        <div className="flex items-center gap-2 ml-3 shrink-0 text-[#b5bac1]">
          <button
            onClick={() => {
              setContent(prev => prev + ' 😊');
              textareaRef.current?.focus();
            }}
            disabled={disabled}
            title="Add Emoji"
            className="hover:text-white transition-colors cursor-pointer disabled:opacity-40"
          >
            <Smile className="w-5 h-5" />
          </button>
          <button
            onClick={handleSend}
            disabled={disabled || (!content.trim() && pendingAttachments.length === 0) || isSubmitting}
            title={isSubmitting ? 'Sending...' : 'Send Message'}
            className="p-1.5 rounded bg-[#5865f2] text-white hover:bg-[#4752c4] disabled:opacity-40 disabled:hover:bg-[#5865f2] transition-colors cursor-pointer"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
