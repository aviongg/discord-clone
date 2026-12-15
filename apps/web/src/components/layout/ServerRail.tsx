import React, { useState } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { Server } from '@discord-clone/shared';
import { Plus } from 'lucide-react';

interface ServerRailProps {
  servers: Server[];
  onSelectServer: (server: Server | null) => void;
}

export const ServerRail: React.FC<ServerRailProps> = ({ servers, onSelectServer }) => {
  const { currentServerId, isDMsView, openModal } = useUIStore();
  const { serverUnreads, dmUnreads } = useNotificationStore();
  const [tooltip, setTooltip] = useState<{ text: string; top: number } | null>(null);

  const totalDmUnreads = Object.values(dmUnreads).reduce((a, b) => a + b, 0);

  const showTooltip = (e: React.MouseEvent<HTMLElement>, text: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({ text, top: rect.top + rect.height / 2 });
  };

  return (
    <nav className="w-[72px] h-full bg-[#1e1f22] flex flex-col items-center py-3 gap-2 select-none shrink-0 z-30 relative">
      {/* Floating Discord-style Server Tooltip */}
      {tooltip && (
        <div
          className="fixed left-[78px] -translate-y-1/2 z-[100] pointer-events-none bg-[#111214] text-[#f2f3f5] text-xs font-semibold px-3 py-1.5 rounded-md shadow-xl border border-[#202225] whitespace-nowrap"
          style={{ top: `${tooltip.top}px` }}
        >
          <span className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-[#111214] border-l border-b border-[#202225] rotate-45" />
          <span className="relative">{tooltip.text}</span>
        </div>
      )}

      {/* Home / Direct Messages Button */}
      <div className="relative group flex items-center justify-center w-full">
        {/* Active Pill Indicator */}
        <div
          className={`absolute left-0 w-1 bg-white rounded-r-full transition-all duration-200 ${
            isDMsView
              ? 'h-10'
              : totalDmUnreads > 0
              ? 'h-2'
              : 'h-0 group-hover:h-5'
          }`}
        />
        <div
          className="relative"
          onMouseEnter={e => showTooltip(e, 'Direct Messages')}
          onMouseLeave={() => setTooltip(null)}
        >
          <button
            onClick={() => onSelectServer(null)}
            title="Direct Messages"
            aria-label="Direct Messages"
            className={`w-12 h-12 flex items-center justify-center transition-all duration-200 overflow-hidden cursor-pointer ${
              isDMsView
                ? 'bg-[#5865f2] rounded-2xl text-white'
                : 'bg-[#313338] rounded-3xl group-hover:rounded-2xl group-hover:bg-[#5865f2] text-[#dbdee1] group-hover:text-white'
            }`}
          >
            <svg className="w-7 h-7 fill-current pointer-events-none" viewBox="0 0 127.14 96.36">
              <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,45.91,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,45.91,96.12,53,91.08,65.69,84.69,65.69Z" />
            </svg>
          </button>

          {/* Unread DM badge overlapping top-right corner */}
          {totalDmUnreads > 0 && !isDMsView && (
            <span className="absolute -top-1 -right-1 z-20 min-w-[20px] h-5 px-1.5 flex items-center justify-center bg-[#f23f43] text-white text-[11px] font-bold leading-none rounded-full border-[3px] border-[#1e1f22] shadow-sm pointer-events-none select-none">
              {totalDmUnreads > 99 ? '99+' : totalDmUnreads}
            </span>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="w-8 h-[2px] bg-[#35373c] rounded my-0.5" />

      {/* Server List */}
      <div className="flex-1 w-full flex flex-col items-center gap-2 overflow-y-auto overflow-x-hidden no-scrollbar py-0.5">
        {servers.map(server => {
          const isSelected = !isDMsView && currentServerId === server.id;
          const unreadCount = serverUnreads[server.id] || 0;
          const initials = server.name
            .split(' ')
            .map(n => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();

          return (
            <div key={server.id} className="relative group flex items-center justify-center w-full">
              {/* Left Pill */}
              <div
                className={`absolute left-0 w-1 bg-white rounded-r-full transition-all duration-200 ${
                  isSelected
                    ? 'h-10'
                    : unreadCount > 0
                    ? 'h-2'
                    : 'h-0 group-hover:h-5'
                }`}
              />

              <div
                className="relative"
                onMouseEnter={e => showTooltip(e, server.name)}
                onMouseLeave={() => setTooltip(null)}
              >
                <button
                  onClick={() => onSelectServer(server)}
                  title={server.name}
                  aria-label={server.name}
                  className={`w-12 h-12 flex items-center justify-center font-semibold text-sm transition-all duration-200 overflow-hidden cursor-pointer ${
                    isSelected
                      ? 'bg-[#5865f2] rounded-2xl text-white'
                      : 'bg-[#313338] text-[#dbdee1] rounded-3xl group-hover:rounded-2xl group-hover:bg-[#5865f2] group-hover:text-white'
                  }`}
                >
                  {server.icon ? (
                    <img src={server.icon} alt={server.name} className="w-full h-full object-cover pointer-events-none" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </button>

                {/* Server Unread Badge overlapping top-right corner */}
                {unreadCount > 0 && !isSelected && (
                  <span className="absolute -top-1 -right-1 z-20 min-w-[20px] h-5 px-1.5 flex items-center justify-center bg-[#f23f43] text-white text-[11px] font-bold leading-none rounded-full border-[3px] border-[#1e1f22] shadow-sm pointer-events-none select-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Server Button */}
        <div
          className="relative group flex items-center justify-center w-full mt-1"
          onMouseEnter={e => showTooltip(e, 'Add a Server')}
          onMouseLeave={() => setTooltip(null)}
        >
          <div className="absolute left-0 w-1 bg-white rounded-r-full h-0 group-hover:h-5 transition-all duration-200" />
          <button
            onClick={() => openModal('createServer')}
            title="Add a Server"
            aria-label="Add a Server"
            className="w-12 h-12 flex items-center justify-center rounded-3xl group-hover:rounded-2xl bg-[#313338] group-hover:bg-[#23a559] text-[#23a559] group-hover:text-white transition-all duration-200 cursor-pointer"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>
    </nav>
  );
};
