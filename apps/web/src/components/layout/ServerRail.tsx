import React from 'react';
import { useUIStore } from '../../stores/uiStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { Server } from '@discord-clone/shared';
import { Plus, Compass } from 'lucide-react';

interface ServerRailProps {
  servers: Server[];
  onSelectServer: (server: Server | null) => void;
}

export const ServerRail: React.FC<ServerRailProps> = ({ servers, onSelectServer }) => {
  const { currentServerId, isDMsView, openModal } = useUIStore();
  const { serverUnreads, dmUnreads } = useNotificationStore();

  const totalDmUnreads = Object.values(dmUnreads).reduce((a, b) => a + b, 0);

  return (
    <nav className="w-[72px] h-full bg-[#1e1f22] flex flex-col items-center py-3 gap-2 select-none shrink-0 z-20">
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
        <div className="relative">
          <button
            onClick={() => onSelectServer(null)}
            title="Direct Messages"
            className={`w-12 h-12 flex items-center justify-center transition-all duration-200 overflow-hidden ${
              isDMsView
                ? 'bg-[#5865f2] rounded-2xl text-white'
                : 'bg-[#313338] rounded-3xl group-hover:rounded-2xl group-hover:bg-[#5865f2] text-[#dbdee1] group-hover:text-white'
            }`}
          >
            {/* Discord Icon */}
            <svg className="w-7 h-7 fill-current pointer-events-none" viewBox="0 0 127.14 96.36">
              <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,45.91,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,45.91,96.12,53,91.08,65.69,84.69,65.69Z" />
            </svg>
          </button>

          {/* Unread DM badge - positioned on the top-right corner of the icon */}
          {totalDmUnreads > 0 && !isDMsView && (
            <span className="absolute -top-1 -right-1 z-20 min-w-[20px] h-5 px-1.5 flex items-center justify-center bg-[#f23f43] text-white text-[11px] font-bold leading-none rounded-full border-[3px] border-[#1e1f22] shadow-sm pointer-events-none select-none">
              {totalDmUnreads > 99 ? '99+' : totalDmUnreads}
            </span>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="w-8 h-[2px] bg-[#35373c] rounded my-1" />

      {/* Server List */}
      <div className="flex-1 w-full flex flex-col items-center gap-2 overflow-y-auto overflow-x-hidden no-scrollbar">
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

              <div className="relative">
                <button
                  onClick={() => onSelectServer(server)}
                  title={server.name}
                  className={`w-12 h-12 flex items-center justify-center font-semibold text-sm transition-all duration-200 overflow-hidden ${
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

                {/* Server Unread Badge - Positioned on the top-right corner of the server logo */}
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
        <div className="relative group flex items-center justify-center w-full mt-1">
          <div className="absolute left-0 w-1 bg-white rounded-r-full h-0 group-hover:h-5 transition-all duration-200" />
          <button
            onClick={() => openModal('createServer')}
            title="Add a Server"
            className="w-12 h-12 flex items-center justify-center rounded-3xl group-hover:rounded-2xl bg-[#313338] group-hover:bg-[#23a559] text-[#23a559] group-hover:text-white transition-all duration-200"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>
    </nav>
  );
};
