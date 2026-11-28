import React, { useState } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { apiRequest } from '../../services/api';
import { X, Plus, Trash2, BarChart2 } from 'lucide-react';

interface CreatePollModalProps {
  channelId: string;
  onCreated?: () => void;
}

export const CreatePollModal: React.FC<CreatePollModalProps> = ({ channelId, onCreated }) => {
  const { closeModal } = useUIStore();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [durationHours, setDurationHours] = useState(24);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  const addOption = () => {
    if (options.length < 6) {
      setOptions([...options, '']);
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, val: string) => {
    const updated = [...options];
    updated[index] = val;
    setOptions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validOptions = options.map(o => o.trim()).filter(Boolean);
    if (validOptions.length < 2) {
      setError('Please provide at least 2 options.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await apiRequest(`/api/polls/channel/${channelId}`, {
        method: 'POST',
        body: JSON.stringify({
          question: question.trim(),
          options: validOptions,
          durationHours,
        }),
      });
      closeModal();
      onCreated?.();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md bg-[#313338] rounded-xl overflow-hidden shadow-2xl border border-[#202225] select-none animate-in fade-in zoom-in-95 duration-150">
        <div className="p-5 flex items-center justify-between border-b border-[#202225]">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-[#5865f2]" />
            <h2 className="font-bold text-white text-lg">Create Anonymous Poll</h2>
          </div>
          <button onClick={closeModal} className="text-[#949ba4] hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-2.5 rounded bg-[#f23f43]/15 text-[#f23f43] text-xs font-medium border border-[#f23f43]/30">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
              Question
            </label>
            <input
              type="text"
              required
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Ask a question..."
              className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1.5">
              Options (2 to 6)
            </label>
            <div className="space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={e => updateOption(i, e.target.value)}
                    placeholder={`Option ${i + 1}`}
                    className="flex-1 p-2 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(i)}
                      className="p-2 text-[#949ba4] hover:text-[#f23f43]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {options.length < 6 && (
              <button
                type="button"
                onClick={addOption}
                className="mt-2 text-xs font-semibold text-[#5865f2] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add another option</span>
              </button>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#202225]">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 text-sm font-semibold text-[#b5bac1] hover:underline"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              className="px-5 py-2 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold disabled:opacity-50"
            >
              {isLoading ? 'Creating...' : 'Create Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
