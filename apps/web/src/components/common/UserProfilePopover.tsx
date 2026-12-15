import React, { useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { apiRequest } from '../../services/api';
import { DirectConversation } from '@discord-clone/shared';
import { X, MessageSquare, ShieldAlert, ShieldCheck, Calendar } from 'lucide-react';

interface UserProfilePopoverProps {
  onDMCreated?: (dm: DirectConversation) => void;
}

export const UserProfilePopover: React.FC<UserProfilePopoverProps> = ({ onDMCreated }) => {
  const { profilePopover, setProfilePopover, setCurrentDM } = useUIStore();
  const { user: currentUser } = useAuthStore();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfilePopover(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [setProfilePopover]);

  if (!profilePopover) return null;

  const { user, role } = profilePopover;
  const isSelf = currentUser?.id === user.id;

  const statusColor =
    user.status === 'online'
      ? 'bg-[#23a559]'
      : user.status === 'idle'
      ? 'bg-[#f0b232]'
      : user.status === 'dnd'
      ? 'bg-[#f23f43]'
      : 'bg-[#80848e]';

  const statusLabel =
    user.status === 'online'
      ? 'Online'
      : user.status === 'idle'
      ? 'Idle'
      : user.status === 'dnd'
      ? 'Do Not Disturb'
      : 'Offline';

  const handleOpenDM = async () => {
    if (isSelf) return;
    try {
      const dm = await apiRequest<DirectConversation>('/api/dms', {
        method: 'POST',
        body: JSON.stringify({ recipientId: user.id }),
      });
      onDMCreated?.(dm);
      setProfilePopover(null);
      setCurrentDM(dm.id);
    } catch (err) {
      console.error('Failed to open DM:', err);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => setProfilePopover(null)}
    >
      <div
        className="w-[340px] rounded-xl overflow-hidden bg-[#111214] border border-[#202225] shadow-2xl select-none text-[#dbdee1]"
        onClick={e => e.stopPropagation()}
      >
        {/* Banner */}
        <div
          className="h-[68px] w-full relative"
          style={{ backgroundColor: user.bannerColor || '#5865f2' }}
        >
          <button
            onClick={() => setProfilePopover(null)}
            title="Close Profile"
            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar + Status Cutout */}
        <div className="px-4 pb-4 relative">
          <div className="relative -mt-10 mb-3 inline-block">
            <img
              src={user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
              alt={user.displayName}
              className="w-20 h-20 rounded-full border-[6px] border-[#111214] object-cover bg-[#1e1f22]"
            />
            <span
              title={statusLabel}
              className={`absolute bottom-1 right-1 w-5 h-5 rounded-full border-[4px] border-[#111214] ${statusColor}`}
            />
          </div>

          {/* Card Inner */}
          <div className="bg-[#1e1f22] rounded-lg p-3.5 border border-[#2b2d31] space-y-3">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-lg font-bold text-white leading-tight">{user.displayName}</h3>
                {role === 'OWNER' && (
                  <span title="Server Owner">
                    <ShieldAlert className="w-4 h-4 text-[#f0b232]" />
                  </span>
                )}
                {(role === 'ADMIN' || role === 'MODERATOR') && (
                  <span title={role}>
                    <ShieldCheck className="w-4 h-4 text-[#5865f2]" />
                  </span>
                )}
              </div>
              <div className="text-xs text-[#b5bac1]">@{user.username}</div>
              {user.customStatus && (
                <div className="mt-2 text-xs text-[#dbdee1] bg-[#2b2d31] px-2.5 py-1.5 rounded border border-[#35373c]/60">
                  {user.customStatus}
                </div>
              )}
            </div>

            <div className="h-[1px] bg-[#2b2d31]" />

            {user.bio && (
              <div>
                <div className="text-[11px] font-bold uppercase text-[#b5bac1] mb-1 tracking-wide">
                  About Me
                </div>
                <p className="text-xs text-[#dbdee1] leading-relaxed select-text">{user.bio}</p>
              </div>
            )}

            <div>
              <div className="text-[11px] font-bold uppercase text-[#b5bac1] mb-1 tracking-wide">
                Member Since
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#949ba4]">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Fall 2026'}
                </span>
              </div>
            </div>

            {role && (
              <div>
                <div className="text-[11px] font-bold uppercase text-[#b5bac1] mb-1 tracking-wide">
                  Role
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#2b2d31] text-[11px] font-medium text-[#f2f3f5]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      role === 'OWNER'
                        ? 'bg-[#f0b232]'
                        : role === 'ADMIN' || role === 'MODERATOR'
                        ? 'bg-[#5865f2]'
                        : 'bg-[#23a559]'
                    }`}
                  />
                  {role}
                </span>
              </div>
            )}

            {!isSelf && (
              <button
                onClick={handleOpenDM}
                className="w-full mt-1 py-2 px-3 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Message @{user.username}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
