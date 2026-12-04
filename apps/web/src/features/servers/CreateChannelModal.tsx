import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { apiRequest } from '../../services/api';
import { Channel, FocusRoom } from '@discord-clone/shared';
import { X, Hash, Volume2, Timer } from 'lucide-react';

interface CreateChannelModalProps {
  serverId: string;
  mode: 'channel' | 'focusRoom';
  defaultCategoryId?: string | null;
  onChannelCreated?: (ch: Channel) => void;
  onFocusRoomCreated?: (room: FocusRoom) => void;
}

export const CreateChannelModal: React.FC<CreateChannelModalProps> = ({
  serverId,
  mode,
  defaultCategoryId,
  onChannelCreated,
  onFocusRoomCreated,
}) => {
  const { closeModal } = useUIStore();
  const [name, setName] = useState('');
  const [type, setType] = useState<'TEXT' | 'VOICE'>('TEXT');
  const [topic, setTopic] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [closeModal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      if (mode === 'focusRoom') {
        const room = await apiRequest<FocusRoom>(`/api/focus-rooms/server/${serverId}`, {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            description: topic.trim() || undefined,
          }),
        });
        closeModal();
        onFocusRoomCreated?.(room);
      } else {
        const ch = await apiRequest<Channel>(`/api/servers/${serverId}/channels`, {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            type,
            topic: topic.trim() || undefined,
            categoryId: defaultCategoryId || undefined,
          }),
        });
        closeModal();
        onChannelCreated?.(ch);
      }
    } catch (err: any) {
      setError(err.message || 'Creation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={closeModal}>
      <div
        className="w-full max-w-md bg-[#313338] rounded-xl overflow-hidden shadow-2xl border border-[#202225] select-none"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5 flex items-center justify-between border-b border-[#202225]">
          <h2 className="font-bold text-white text-lg">
            {mode === 'focusRoom' ? 'Create Focus Room' : 'Create Channel'}
          </h2>
          <button onClick={closeModal} className="text-[#949ba4] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-2.5 rounded bg-[#f23f43]/15 text-[#f23f43] text-xs border border-[#f23f43]/30">
              {error}
            </div>
          )}

          {mode === 'channel' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-[#b5bac1]">Channel Type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('TEXT')}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-left transition-colors ${
                    type === 'TEXT'
                      ? 'bg-[#404249] border-[#5865f2] text-white'
                      : 'bg-[#2b2d31] border-[#202225] text-[#b5bac1]'
                  }`}
                >
                  <Hash className="w-5 h-5 text-[#80848e]" />
                  <div>
                    <div className="text-sm font-semibold">Text</div>
                    <div className="text-[11px] text-[#949ba4]">Messages & polls</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setType('VOICE')}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-left transition-colors ${
                    type === 'VOICE'
                      ? 'bg-[#404249] border-[#5865f2] text-white'
                      : 'bg-[#2b2d31] border-[#202225] text-[#b5bac1]'
                  }`}
                >
                  <Volume2 className="w-5 h-5 text-[#80848e]" />
                  <div>
                    <div className="text-sm font-semibold">Voice</div>
                    <div className="text-[11px] text-[#949ba4]">WebRTC audio</div>
                  </div>
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
              {mode === 'focusRoom' ? 'Room Name' : 'Channel Name'}
            </label>
            <div className="relative flex items-center">
              {mode === 'focusRoom' ? (
                <Timer className="w-4 h-4 absolute left-3 text-[#949ba4]" />
              ) : type === 'VOICE' ? (
                <Volume2 className="w-4 h-4 absolute left-3 text-[#949ba4]" />
              ) : (
                <Hash className="w-4 h-4 absolute left-3 text-[#949ba4]" />
              )}
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={mode === 'focusRoom' ? 'e.g. Finals Revision' : 'new-channel'}
                className="w-full bg-[#1e1f22] pl-9 pr-3 py-2.5 rounded text-sm text-white placeholder-[#80848e] outline-none border border-[#202225] focus:border-[#5865f2]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
              {mode === 'focusRoom' ? 'Description (Optional)' : 'Topic (Optional)'}
            </label>
            <input
              type="text"
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder={mode === 'focusRoom' ? 'What are we studying?' : 'Channel purpose'}
              className="w-full bg-[#1e1f22] px-3 py-2 rounded text-sm text-white placeholder-[#80848e] outline-none border border-[#202225] focus:border-[#5865f2]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[#202225]">
            <button type="button" onClick={closeModal} className="px-4 py-2 text-sm text-[#b5bac1] hover:underline">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || isSubmitting}
              className="px-5 py-2 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
