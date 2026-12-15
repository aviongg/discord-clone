import React, { useState, useEffect } from 'react';
import { Suggestion, SuggestionStatus } from '@discord-clone/shared';
import { useUIStore } from '../../stores/uiStore';
import { apiRequest } from '../../services/api';
import { X, ThumbsUp, Plus, Lightbulb, ShieldCheck } from 'lucide-react';

interface SuggestionsModalProps {
  serverId: string;
}

export const SuggestionsModal: React.FC<SuggestionsModalProps> = ({ serverId }) => {
  const { closeModal } = useUIStore();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const loadSuggestions = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest<Suggestion[]>(
        `/api/suggestions/server/${serverId}${
          filterStatus !== 'ALL' ? `?status=${filterStatus}` : ''
        }`
      );
      setSuggestions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSuggestions();
  }, [serverId, filterStatus]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [closeModal]);

  const handleUpvote = async (suggestionId: string) => {
    try {
      const res = await apiRequest<{ suggestionId: string; upvotesCount: number; userHasUpvoted: boolean }>(
        `/api/suggestions/${suggestionId}/upvote`,
        { method: 'POST' }
      );
      setSuggestions(prev =>
        prev.map(s =>
          s.id === suggestionId
            ? { ...s, upvotesCount: res.upvotesCount, userHasUpvoted: res.userHasUpvoted }
            : s
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    try {
      await apiRequest(`/api/suggestions/server/${serverId}`, {
        method: 'POST',
        body: JSON.stringify({ title, description }),
      });
      setTitle('');
      setDescription('');
      setShowCreateForm(false);
      loadSuggestions();
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusBadge = (status: SuggestionStatus) => {
    switch (status) {
      case 'APPROVED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#23a559]/20 text-[#23a559]">APPROVED</span>;
      case 'UNDER_REVIEW':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#f0b232]/20 text-[#f0b232]">UNDER REVIEW</span>;
      case 'IMPLEMENTED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#5865f2]/20 text-[#5865f2]">IMPLEMENTED</span>;
      case 'REJECTED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#f23f43]/20 text-[#f23f43]">REJECTED</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#35373c] text-[#b5bac1]">OPEN</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl bg-[#313338] rounded-xl overflow-hidden shadow-2xl border border-[#202225] select-none flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#202225] flex items-center justify-between bg-[#2b2d31]">
          <div className="flex items-center gap-2.5">
            <Lightbulb className="w-6 h-6 text-[#f0b232]" />
            <div>
              <h2 className="font-bold text-white text-lg">Anonymous Suggestions</h2>
              <div className="flex items-center gap-1.5 text-xs text-[#23a559]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Submissions & votes are cryptographically anonymous</span>
              </div>
            </div>
          </div>
          <button onClick={closeModal} className="text-[#949ba4] hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar & Filters */}
        <div className="px-5 py-3 border-b border-[#202225] flex items-center justify-between gap-2 bg-[#2b2d31]/50">
          <div className="flex items-center gap-1.5 text-xs">
            {['ALL', 'OPEN', 'UNDER_REVIEW', 'APPROVED', 'IMPLEMENTED'].map(st => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                  filterStatus === st
                    ? 'bg-[#5865f2] text-white'
                    : 'text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#23a559] hover:bg-[#1f924e] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Suggestion</span>
          </button>
        </div>

        {/* Create Form Drawer */}
        {showCreateForm && (
          <form onSubmit={handleCreate} className="p-4 bg-[#232428] border-b border-[#35373c] space-y-3">
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Suggestion title..."
              className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c]"
            />
            <textarea
              required
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Detailed description of your idea or recommendation..."
              className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-3 py-1.5 text-xs text-[#949ba4] hover:underline"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#5865f2] text-white text-xs font-semibold"
              >
                Submit Anonymously
              </button>
            </div>
          </form>
        )}

        {/* Suggestions List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {isLoading ? (
            <div className="text-center py-10 text-sm text-[#949ba4]">Loading suggestions...</div>
          ) : suggestions.length === 0 ? (
            <div className="text-center py-10 text-sm text-[#949ba4]">
              No suggestions in this category yet. Be the first to submit!
            </div>
          ) : (
            suggestions.map(s => (
              <div
                key={s.id}
                className="p-4 rounded-xl bg-[#2b2d31] border border-[#35373c] flex items-start gap-4"
              >
                {/* Upvote Button */}
                <button
                  onClick={() => handleUpvote(s.id)}
                  className={`flex flex-col items-center justify-center w-12 py-2 rounded-lg border transition-colors shrink-0 ${
                    s.userHasUpvoted
                      ? 'border-[#5865f2] bg-[#5865f2]/20 text-[#5865f2]'
                      : 'border-[#35373c] bg-[#1e1f22] text-[#949ba4] hover:border-[#4e5058] hover:text-white'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4 mb-1" />
                  <span className="text-xs font-bold">{s.upvotesCount}</span>
                </button>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="font-semibold text-white text-sm truncate">{s.title}</h4>
                    {getStatusBadge(s.status)}
                  </div>
                  <p className="text-xs text-[#dbdee1] leading-relaxed whitespace-pre-wrap">
                    {s.description}
                  </p>
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-[#80848e]">
                    <span>Anonymous Member</span>
                    <span>•</span>
                    <span>{new Date(s.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
