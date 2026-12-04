import React, { useState, useEffect, useCallback } from 'react';
import { Server, Channel, FocusRoom, DirectConversation, SearchMessageResult, SOCKET_EVENTS } from '@discord-clone/shared';
import { useUIStore } from '../../stores/uiStore';
import { useChatStore } from '../../stores/chatStore';
import { useVoiceStore } from '../../stores/voiceStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { apiRequest } from '../../services/api';
import { getSocket } from '../../services/socket';
import { ServerRail } from './ServerRail';
import { ChannelSidebar } from './ChannelSidebar';
import { MembersSidebar } from './MembersSidebar';
import { ChatArea } from '../../features/chat/ChatArea';
import { FocusRoomView } from '../../features/focus/FocusRoomView';
import { VoiceChannelView } from '../../features/voice/VoiceChannelView';
import { FriendsView } from '../../features/friends/FriendsView';
import { DMChatView } from '../../features/dms/DMChatView';
import { CreateServerModal } from '../../features/servers/CreateServerModal';
import { CreateChannelModal } from '../../features/servers/CreateChannelModal';
import { CreatePollModal } from '../../features/polls/CreatePollModal';
import { CreateDMModal } from '../../features/dms/CreateDMModal';
import { SuggestionsModal } from '../../features/suggestions/SuggestionsModal';
import { AISummaryModal } from '../../features/ai/AISummaryModal';
import { SettingsModal } from '../../features/settings/SettingsModal';
import { UserProfilePopover } from '../common/UserProfilePopover';

export const AppLayout: React.FC = () => {
  const {
    currentServerId,
    currentChannelId,
    currentDMId,
    isDMsView,
    activeFocusRoomId,
    activeVoiceChannelId,
    showMembersSidebar,
    activeModal,
    modalCategoryId,
    setCurrentServer,
    setCurrentChannel,
    setActiveFocusRoom,
    setActiveVoiceChannel,
    setCurrentDM,
    theme,
  } = useUIStore();

  const [servers, setServers] = useState<Server[]>([]);
  const [currentServer, setCurrentServerData] = useState<Server | null>(null);
  const [dms, setDms] = useState<(DirectConversation & { otherParticipant?: any })[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDMs = useCallback(async () => {
    try {
      const dmList = await apiRequest<(DirectConversation & { otherParticipant?: any })[]>('/api/dms');
      setDms(dmList);
      return dmList;
    } catch (_) {
      return [];
    }
  }, []);

  const refreshCurrentServer = useCallback(async (serverId?: string) => {
    const sid = serverId || useUIStore.getState().currentServerId;
    if (!sid) return;
    try {
      const detailed = await apiRequest<Server>(`/api/servers/${sid}`);
      setCurrentServerData(detailed);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const [serverList, dmList] = await Promise.all([
        apiRequest<Server[]>('/api/servers'),
        apiRequest<(DirectConversation & { otherParticipant?: any })[]>('/api/dms'),
      ]);
      setServers(serverList);
      setDms(dmList);

      // Join Socket.IO rooms for all user servers so live unreads & voice updates arrive across every server
      const socket = getSocket();
      for (const s of serverList) {
        socket.emit(SOCKET_EVENTS.JOIN_SERVER, s.id);
      }

      // Restore view from current URL pathname (supports refresh persistence)
      const path =
        window.location.pathname && window.location.pathname !== '/'
          ? window.location.pathname
          : localStorage.getItem('discord_last_route') || '';

      const dmMatch = path.match(/^\/channels\/@me(?:\/([^/]+))?$/);
      const focusMatch = path.match(/^\/channels\/([^/]+)\/focus\/([^/]+)$/);
      const voiceMatch = path.match(/^\/channels\/([^/]+)\/voice\/([^/]+)$/);
      const channelMatch = path.match(/^\/channels\/([^/]+)\/([^/]+)$/);

      if (dmMatch) {
        const targetDmId = dmMatch[1] || null;
        setCurrentServer(null);
        setCurrentServerData(null);
        if (targetDmId && dmList.some(d => d.id === targetDmId)) {
          setCurrentDM(targetDmId);
        } else {
          setCurrentDM(null); // FriendsView
        }
        return;
      }

      if (focusMatch || voiceMatch || channelMatch) {
        const sid = (focusMatch || voiceMatch || channelMatch)![1];
        const targetId = (focusMatch || voiceMatch || channelMatch)![2];
        const matchingServer = serverList.find(s => s.id === sid);
        if (matchingServer) {
          const detailed = await apiRequest<Server>(`/api/servers/${matchingServer.id}`);
          setCurrentServer(matchingServer.id);
          setCurrentServerData(detailed);

          if (focusMatch && detailed.focusRooms?.some(r => r.id === targetId)) {
            setActiveFocusRoom(targetId, matchingServer.id);
            return;
          }
          if (voiceMatch && detailed.channels?.some(c => c.id === targetId && c.type === 'VOICE')) {
            setActiveVoiceChannel(targetId, matchingServer.id);
            return;
          }
          if (channelMatch && detailed.channels?.some(c => c.id === targetId)) {
            setCurrentChannel(targetId, matchingServer.id);
            return;
          }
        }
      }

      // Default landing: first server & #general (or first text channel)
      if (serverList.length > 0) {
        const tufOrFirst =
          serverList.find(s => s.name === 'TUF Study Hub') || serverList[0];
        await handleSelectServer(tufOrFirst);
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

    const socket = getSocket();
    const handleUnread = (data: { directConversationId?: string }) => {
      if (data.directConversationId) {
        fetchDMs();
      }
    };
    socket.on(SOCKET_EVENTS.UNREAD_UPDATE, handleUnread);
    useChatStore.getState().setOnDMMessageReceived(() => {
      fetchDMs();
    });

    const handlePopState = () => {
      loadInitialData();
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      socket.off(SOCKET_EVENTS.UNREAD_UPDATE, handleUnread);
      useChatStore.getState().setOnDMMessageReceived(undefined);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleSelectServer = async (server: Server | null) => {
    if (!server) {
      setCurrentServer(null);
      setCurrentServerData(null);
      setCurrentDM(null); // Open Friends view by default when clicking Home; user can pick any DM in sidebar
      await fetchDMs();
      return;
    }

    try {
      const detailedServer = await apiRequest<Server>(`/api/servers/${server.id}`);
      getSocket().emit(SOCKET_EVENTS.JOIN_SERVER, server.id);
      setCurrentServer(server.id);
      setCurrentServerData(detailedServer);

      const defaultTextChannel =
        detailedServer.channels?.find(c => c.type === 'TEXT' && c.name === 'general') ||
        detailedServer.channels?.find(c => c.type === 'TEXT');
      if (defaultTextChannel) {
        setCurrentChannel(defaultTextChannel.id, server.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectVoiceChannel = async (channel: Channel) => {
    if (!currentServer) return;
    setActiveVoiceChannel(channel.id, currentServer.id);
    const voiceState = useVoiceStore.getState();
    if (!voiceState.isConnected || voiceState.channelId !== channel.id) {
      await voiceState.joinVoice(
        { id: channel.id, name: channel.name },
        { id: currentServer.id, name: currentServer.name }
      );
    }
  };

  const handleDMCreated = (dm: DirectConversation) => {
    setDms(prev => {
      if (prev.some(d => d.id === dm.id)) return prev;
      return [dm, ...prev];
    });
    fetchDMs();
  };

  const handleJumpToSearchResult = async (result: SearchMessageResult) => {
    if (result.channelId && result.serverId) {
      if (currentServerId !== result.serverId) {
        const detailed = await apiRequest<Server>(`/api/servers/${result.serverId}`);
        setCurrentServer(result.serverId);
        setCurrentServerData(detailed);
      }
      setCurrentChannel(result.channelId, result.serverId);
    } else if (result.directConversationId) {
      setCurrentDM(result.directConversationId);
    }
  };

  const currentChannel = currentServer?.channels?.find(c => c.id === currentChannelId) || null;
  const currentVoiceChannel =
    currentServer?.channels?.find(c => c.id === activeVoiceChannelId && c.type === 'VOICE') || null;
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

      {/* 2. Channel / DM Sidebar (240px) */}
      <ChannelSidebar
        server={currentServer}
        channels={currentServer?.channels || []}
        focusRooms={currentServer?.focusRooms || []}
        dms={dms}
        onSelectChannel={ch => setCurrentChannel(ch.id, currentServer?.id)}
        onSelectFocusRoom={room => setActiveFocusRoom(room.id, currentServer?.id)}
        onSelectVoiceChannel={handleSelectVoiceChannel}
        onSelectDM={dmId => setCurrentDM(dmId)}
      />

      {/* 3. Main Center Content Area */}
      <main className="flex-1 h-full flex flex-col min-w-0 bg-[#313338] relative">
        {isDMsView ? (
          currentDMId && currentDM ? (
            <DMChatView dm={currentDM} />
          ) : (
            <FriendsView onDMCreated={handleDMCreated} />
          )
        ) : activeFocusRoomId && currentFocusRoom ? (
          <FocusRoomView
            room={currentFocusRoom}
            onRefresh={() => refreshCurrentServer()}
          />
        ) : activeVoiceChannelId && currentVoiceChannel && currentServer ? (
          <VoiceChannelView
            channel={currentVoiceChannel}
            serverName={currentServer.name}
          />
        ) : currentChannel ? (
          <ChatArea channel={currentChannel} onJumpToResult={handleJumpToSearchResult} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-[#949ba4] text-sm">
            {isLoading ? 'Loading workspace...' : 'Select a channel or focus room to start'}
          </div>
        )}
      </main>

      {/* 4. Members Sidebar (240px, Collapsible) */}
      {!isDMsView && !activeFocusRoomId && !activeVoiceChannelId && showMembersSidebar && currentServer?.members && (
        <MembersSidebar members={currentServer.members} />
      )}

      {/* User Profile Popover */}
      <UserProfilePopover onDMCreated={handleDMCreated} />

      {/* Modals Container */}
      {activeModal === 'createServer' && (
        <CreateServerModal
          onCreated={(newServer: Server) => {
            setServers(prev => [...prev, newServer]);
            handleSelectServer(newServer);
          }}
        />
      )}

      {(activeModal === 'createChannel' || activeModal === 'createFocusRoom') && currentServer && (
        <CreateChannelModal
          serverId={currentServer.id}
          mode={activeModal === 'createFocusRoom' ? 'focusRoom' : 'channel'}
          defaultCategoryId={modalCategoryId}
          onChannelCreated={async ch => {
            await refreshCurrentServer(currentServer.id);
            if (ch.type === 'VOICE') {
              setActiveVoiceChannel(ch.id, currentServer.id);
            } else {
              setCurrentChannel(ch.id, currentServer.id);
            }
          }}
          onFocusRoomCreated={async room => {
            await refreshCurrentServer(currentServer.id);
            setActiveFocusRoom(room.id, currentServer.id);
          }}
        />
      )}

      {activeModal === 'createDM' && <CreateDMModal onCreated={handleDMCreated} />}

      {activeModal === 'createPoll' && currentChannel && (
        <CreatePollModal
          channelId={currentChannel.id}
          onCreated={() => useChatStore.getState().fetchMessages(currentChannel.id)}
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
