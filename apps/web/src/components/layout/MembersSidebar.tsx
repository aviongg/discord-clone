import React, { useState } from 'react';
import { ServerMember } from '@discord-clone/shared';
import { useUIStore } from '../../stores/uiStore';
import { ShieldAlert, ShieldCheck, Search } from 'lucide-react';

interface MembersSidebarProps {
  members: ServerMember[];
}

export const MembersSidebar: React.FC<MembersSidebarProps> = ({ members }) => {
  const { setProfilePopover } = useUIStore();
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = members.filter(m =>
    (m.nickname || m.user.displayName || m.user.username)
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const onlineMembers = filtered.filter(m => m.user.status !== 'offline');
  const offlineMembers = filtered.filter(m => m.user.status === 'offline');

  const renderRoleBadge = (role: string) => {
    if (role === 'OWNER') {
      return (
        <span title="Owner" className="inline-flex items-center ml-1 shrink-0">
          <ShieldAlert className="w-3.5 h-3.5 text-[#f0b232]" />
        </span>
      );
    }
    if (role === 'ADMIN' || role === 'MODERATOR') {
      return (
        <span title={role} className="inline-flex items-center ml-1 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-[#5865f2]" />
        </span>
      );
    }
    return null;
  };

  return (
    <aside className="w-[240px] h-full bg-[#2b2d31] flex flex-col p-3 select-none shrink-0 overflow-y-auto border-l border-[#202225]/40">
      {/* Quick Member Filter Input */}
      <div className="mb-3 px-1">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-2 text-[#949ba4] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter members"
            className="w-full h-7 pl-7 pr-2 rounded bg-[#1e1f22] text-xs text-[#dbdee1] placeholder-[#80848e] outline-none border border-transparent focus:border-[#5865f2]"
          />
        </div>
      </div>

      {/* Online Members */}
      {onlineMembers.length > 0 && (
        <div className="mb-4">
          <h3 className="text-[11px] font-bold text-[#949ba4] uppercase tracking-wider mb-1 px-2">
            ONLINE — {onlineMembers.length}
          </h3>
          <div className="space-y-0.5">
            {onlineMembers.map(m => (
              <button
                key={m.id}
                onClick={() => setProfilePopover({ user: m.user, role: m.role })}
                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[#35373c]/60 cursor-pointer transition-colors group text-left"
              >
                <div className="relative w-8 h-8 rounded-full shrink-0">
                  <img
                    src={m.user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                    alt={m.user.displayName}
                    className="w-full h-full rounded-full object-cover"
                  />
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#2b2d31] ${
                      m.user.status === 'online'
                        ? 'bg-[#23a559]'
                        : m.user.status === 'idle'
                        ? 'bg-[#f0b232]'
                        : 'bg-[#f23f43]'
                    }`}
                  />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <div className="flex items-center text-sm font-medium text-[#dbdee1] group-hover:text-white truncate">
                    <span className="truncate">{m.nickname || m.user.displayName}</span>
                    {renderRoleBadge(m.role)}
                  </div>
                  {m.user.customStatus && (
                    <span className="text-[11px] text-[#949ba4] truncate">
                      {m.user.customStatus}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Offline Members */}
      {offlineMembers.length > 0 && (
        <div>
          <h3 className="text-[11px] font-bold text-[#949ba4] uppercase tracking-wider mb-1 px-2">
            OFFLINE — {offlineMembers.length}
          </h3>
          <div className="space-y-0.5 opacity-60">
            {offlineMembers.map(m => (
              <button
                key={m.id}
                onClick={() => setProfilePopover({ user: m.user, role: m.role })}
                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[#35373c]/60 cursor-pointer transition-colors group text-left"
              >
                <div className="relative w-8 h-8 rounded-full shrink-0 grayscale">
                  <img
                    src={m.user.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=user'}
                    alt={m.user.displayName}
                    className="w-full h-full rounded-full object-cover"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#2b2d31] bg-[#80848e]" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-sm font-medium text-[#dbdee1] truncate">
                    {m.nickname || m.user.displayName}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
