import React, { useState } from 'react';
import { Poll } from '@discord-clone/shared';
import { useAuthStore } from '../../stores/authStore';
import { apiRequest } from '../../services/api';
import { BarChart2, CheckCircle2, ShieldCheck } from 'lucide-react';

interface PollCardProps {
  poll: Poll;
}

export const PollCard: React.FC<PollCardProps> = ({ poll: initialPoll }) => {
  const { user } = useAuthStore();
  const [poll, setPoll] = useState<Poll>(initialPoll);
  const [isVoting, setIsVoting] = useState(false);

  const handleVote = async (optionId: string) => {
    if (poll.isClosed || isVoting) return;
    setIsVoting(true);
    try {
      const updated = await apiRequest<Poll>(`/api/polls/${poll.id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId }),
      });
      setPoll(updated);
    } catch (err) {
      console.error('Vote failed:', err);
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div className="my-2 p-4 rounded-xl bg-[#2b2d31] border border-[#35373c] max-w-lg select-none">
      {/* Poll Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#5865f2] uppercase tracking-wider">
          <BarChart2 className="w-4 h-4" />
          <span>Anonymous Poll</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-[#23a559] bg-[#23a559]/10 px-2 py-0.5 rounded-full font-medium">
          <ShieldCheck className="w-3 h-3" />
          <span>Anonymous Voting</span>
        </div>
      </div>

      <h3 className="font-semibold text-white text-base mb-3 leading-snug">
        {poll.question}
      </h3>

      {/* Options List */}
      <div className="space-y-2 mb-3">
        {poll.options.map(option => {
          const isSelected = poll.userVotedOptionId === option.id;
          return (
            <button
              key={option.id}
              disabled={poll.isClosed || isVoting}
              onClick={() => handleVote(option.id)}
              className={`relative w-full text-left p-3 rounded-lg border transition-all overflow-hidden group ${
                isSelected
                  ? 'border-[#5865f2] bg-[#5865f2]/10'
                  : 'border-[#35373c] bg-[#1e1f22] hover:border-[#4e5058]'
              }`}
            >
              {/* Progress Percentage Fill */}
              <div
                className={`absolute inset-0 transition-all duration-500 opacity-20 pointer-events-none ${
                  isSelected ? 'bg-[#5865f2]' : 'bg-[#949ba4]'
                }`}
                style={{ width: `${option.percentage}%` }}
              />

              <div className="relative flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'border-[#5865f2] bg-[#5865f2] text-white'
                        : 'border-[#949ba4] group-hover:border-white'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </div>
                  <span className="text-sm font-medium text-white">{option.text}</span>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-[#949ba4]">{option.voteCount} votes</span>
                  <span className="text-white">{option.percentage}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-xs text-[#949ba4] pt-2 border-t border-[#35373c]/50">
        <span>{poll.totalVotes} total votes</span>
        <span>{poll.isClosed ? 'Poll Closed' : 'One vote per member'}</span>
      </div>
    </div>
  );
};
