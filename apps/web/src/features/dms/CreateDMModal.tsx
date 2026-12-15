import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { apiRequest } from '../../services/api';
import { DirectConversation, UserProfile } from '@discord-clone/shared';
import { X, Check, Search, Users } from 'lucide-react';

interface CreateDMModalProps {
  onCreated: (dm: DirectConversation) => void;
}

export const CreateDMModal: React.FC<CreateDMModalProps> = ({ onCreated }) => {
  const { closeModal, setCurrentDM } = useUIStore();
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKey);

    apiRequest<{ friends: { friend: UserProfile }[] }>('/api/friends')
      .then(res => setFriends((res.friends || []).map(f => f.friend)))
      .catch(() => {});

    return () => window.removeEventListener('keydown', handleKey);
  }, [closeModal]);

  const toggleUser = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 9 ? [...prev, id] : prev
    );
  };

  const handleCreate = async () => {
    if (selectedIds.length === 0 || isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const payload =
        selectedIds.length === 1
          ? { recipientId: selectedIds[0] }
          : { participantIds: selectedIds, name: groupName.trim() || undefined };

      const dm = await apiRequest<DirectConversation>('/api/dms', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onCreated(dm);
      closeModal();
      setCurrentDM(dm.id);
    } catch (err: any) {
      setError(err.message || 'Could not start conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = friends.filter(
    f =>
      f.displayName.toLowerCase().includes(query.toLowerCase()) ||
      f.username.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={closeModal}>
      <div
        className="w-full max-w-md bg-[#313338] rounded-xl overflow-hidden shadow-2xl border border-[#202225] select-none"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[#202225] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-white text-base">Select Friends</h2>
            <p className="text-xs text-[#949ba4]">
              Pick 1 friend for a Direct Message, or 2+ for a Group DM.
            </p>
          </div>
          <button onClick={closeModal} className="text-[#949ba4] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {error && (
            <div className="p-2 rounded bg-[#f23f43]/15 text-[#f23f43] text-xs border border-[#f23f43]/30">
              {error}
            </div>
          )}

          <div className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-3 text-[#949ba4]" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Type the username of a friend"
              className="w-full bg-[#1e1f22] pl-9 pr-3 py-2 rounded text-sm text-white placeholder-[#80848e] outline-none border border-[#202225] focus:border-[#5865f2]"
            />
          </div>

          {selectedIds.length >= 2 && (
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#5865f2] shrink-0" />
              <input
                type="text"
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
                placeholder="Group name (optional, e.g. FYP Study Squad)"
                className="w-full bg-[#1e1f22] px-3 py-1.5 rounded text-xs text-white placeholder-[#80848e] outline-none border border-[#202225] focus:border-[#5865f2]"
              />
            </div>
          )}

          <div className="max-h-64 overflow-y-auto space-y-1">
            {filtered.map(friend => {
              const checked = selectedIds.includes(friend.id);
              return (
                <button
                  key={friend.id}
                  onClick={() => toggleUser(friend.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-left transition-colors ${
                    checked ? 'bg-[#404249]' : 'hover:bg-[#35373c]/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <img
                      src={friend.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                      alt={friend.displayName}
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                    />
                    <div className="truncate">
                      <div className="text-sm font-medium text-white truncate">{friend.displayName}</div>
                      <div className="text-[11px] text-[#949ba4] truncate">@{friend.username}</div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-[#5865f2] border-[#5865f2] text-white'
                        : 'border-[#80848e]'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="text-xs text-[#949ba4] text-center py-6">No matching friends found.</p>
            )}
          </div>

          <button
            onClick={handleCreate}
            disabled={selectedIds.length === 0 || isLoading}
            className="w-full py-2 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold disabled:opacity-40 transition-colors"
          >
            {isLoading
              ? 'Creating...'
              : selectedIds.length >= 2
              ? `Create Group DM (${selectedIds.length + 1})`
              : 'Create DM'}
          </button>
        </div>
      </div>
    </div>
  );
};
