import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { apiRequest } from '../../services/api';
import { Server } from '@discord-clone/shared';
import { X, Plus, Compass } from 'lucide-react';

interface CreateServerModalProps {
  onCreated: (server: Server) => void;
}

export const CreateServerModal: React.FC<CreateServerModalProps> = ({ onCreated }) => {
  const { closeModal } = useUIStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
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
    if (!name.trim()) return;

    setIsLoading(true);
    setError(null);
    try {
      const server = await apiRequest<Server>('/api/servers', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      closeModal();
      onCreated(server);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md bg-[#313338] rounded-xl overflow-hidden shadow-2xl border border-[#202225] select-none">
        <div className="p-6 text-center border-b border-[#202225]">
          <h2 className="font-bold text-white text-2xl mb-2">Create Your Server</h2>
          <p className="text-xs text-[#949ba4]">
            Your server is where you and your friends hang out. Make yours and start talking.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-2.5 rounded bg-[#f23f43]/15 text-[#f23f43] text-xs font-medium border border-[#f23f43]/30">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
              Server Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. My Study Group"
              className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What is your server about?"
              className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
            />
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-[#202225]">
            <button
              type="button"
              onClick={closeModal}
              className="text-sm font-semibold text-[#b5bac1] hover:underline"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="px-6 py-2 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold disabled:opacity-50"
            >
              {isLoading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
