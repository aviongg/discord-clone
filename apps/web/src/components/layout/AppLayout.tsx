import React, { useState, useEffect } from 'react';
import { Server, Channel, FocusRoom } from '@discord-clone/shared';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { useChatStore } from '../../stores/chatStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { apiRequest } from '../../services/api';
import { ServerRail } from './ServerRail';
import { ChannelSidebar } from './ChannelSidebar';
import { MembersSidebar } from './MembersSidebar';
import { ChatArea } from '../../features/chat/ChatArea';
import { FocusRoomView } from '../../features/focus/FocusRoomView';
import { FriendsView } from '../../features/friends/FriendsView';
import { DMChatView } from '../../features/dms/DMChatView';
import { CreateServerModal } from '../../features/servers/CreateServerModal';
import { CreatePollModal } from '../../features/polls/CreatePollModal';
import { SuggestionsModal } from '../../features/suggestions/SuggestionsModal';
import { AISummaryModal } from '../../features/ai/AISummaryModal';
import { SettingsModal } from '../../features/settings/SettingsModal';

export const AppLayout: React.FC = () => {
  const {
    currentServerId,
    currentChannelId,
    currentDMId,
    isDMsView,
    activeFocusRoomId,
    showMembersSidebar,
    activeModal,
    setCurrentServer,
    setCurrentChannel,
    setActiveFocusRoom,
    setCurrentDM,
    theme,
  } = useUIStore();

  const [servers, setServers] = useState<Server[]>([]);
  const [currentServer, setCurrentServerData] = useState<Server | null>(null);
  const [dms, setDms] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const [serverList, dmList] = await Promise.all([
        apiRequest<Server[]>('/api/servers'),
        apiRequest<any[]>('/api/dms'),
      ]);
      setServers(serverList);
      setDms(dmList);

      if (serverList.length > 0 && !currentServerId && !isDMsView) {
        handleSelectServer(serverList[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
    useNotificationStore.getState().fetchUnreads();
    useNotificationStore.getState().initNotificationSocketListeners();
  }, []);

  const handleSelectServer = async (server: Server | null) => {
    if (!server) {
      // Switch to Home / Direct Messages
      setCurrentServer(null);
      setCurrentServerData(null);
      try {
        const dmList = await apiRequest<any[]>('/api/dms');
        setDms(dmList);
        if (dmList.length > 0) {
          setCurrentDM(dmList[0].id);
        }
      } catch (_) {}
      return;
    }

    try {
      const detailedServer = await apiRequest<Server>(`/api/servers/${server.id}`);
      setCurrentServer(server.id);
      setCurrentServerData(detailedServer);

      const firstTextChannel = detailedServer.channels?.find(c => c.type === 'TEXT');
      if (firstTextChannel) {
        setCurrentChannel(firstTextChannel.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const currentChannel = currentServer?.channels?.find(c => c.id === currentChannelId) || null;
  const currentFocusRoom = currentServer?.focusRooms?.find(r => r.id === activeFocusRoomId) || null;
  const currentDM = dms.find(d => d.id === currentDMId) || null;

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex select-none ${
        theme === 'midnight' ? 'bg-[#000000]' : 'bg-[#313338]'
      }`}
    >
      {/* 1. Server Rail (72px) */}
      <ServerRail servers={servers} onSelectServer={handleSelectServer} />

      {/* 2. Channel Sidebar (240px) */}
      <ChannelSidebar
        server={currentServer}
        channels={currentServer?.channels || []}
        focusRooms={currentServer?.focusRooms || []}
        onSelectChannel={ch => setCurrentChannel(ch.id)}
        onSelectFocusRoom={room => setActiveFocusRoom(room.id)}
      />

      {/* 3. Main Center Content Area */}
      <main className="flex-1 h-full flex flex-col min-w-0 bg-[#313338] relative">
        {isDMsView ? (
          currentDMId && currentDM ? (
            <DMChatView dm={currentDM} />
          ) : (
            <FriendsView />
          )
        ) : activeFocusRoomId && currentFocusRoom ? (
          <FocusRoomView
            room={currentFocusRoom}
            onRefresh={() => currentServer && handleSelectServer(currentServer)}
          />
        ) : currentChannel ? (
          <ChatArea channel={currentChannel} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-[#949ba4] text-sm">
            Select a channel or focus room to start
          </div>
        )}
      </main>

      {/* 4. Members Sidebar (240px, Collapsible) */}
      {!isDMsView && !activeFocusRoomId && showMembersSidebar && currentServer?.members && (
        <MembersSidebar members={currentServer.members} />
      )}

      {/* Modals Container */}
      {activeModal === 'createServer' && (
        <CreateServerModal
          onCreated={(newServer: Server) => {
            setServers(prev => [...prev, newServer]);
            handleSelectServer(newServer);
          }}
        />
      )}

      {activeModal === 'createPoll' && currentChannel && (
        <CreatePollModal
          channelId={currentChannel.id}
          onCreated={() => currentServer && handleSelectServer(currentServer)}
        />
      )}

      {activeModal === 'suggestions' && currentServer && (
        <SuggestionsModal serverId={currentServer.id} />
      )}

      {activeModal === 'aiSummary' && currentChannel && (
        <AISummaryModal channelId={currentChannel.id} />
      )}

      {activeModal === 'settings' && <SettingsModal />}
    </div>
  );
};
