import React, { useEffect } from 'react';
import { Channel } from '@discord-clone/shared';
import { useVoiceStore } from '../../stores/voiceStore';
import { useAuthStore } from '../../stores/authStore';
import {
  Volume2,
  Mic,
  MicOff,
  Headphones,
  PhoneOff,
  Radio,
  Users,
  AlertTriangle,
} from 'lucide-react';

interface VoiceChannelViewProps {
  channel: Channel;
  serverName: string;
}

export const VoiceChannelView: React.FC<VoiceChannelViewProps> = ({ channel, serverName }) => {
  const { user: currentUser } = useAuthStore();
  const {
    isConnected,
    isConnecting,
    channelId: connectedChannelId,
    participants,
    serverVoiceUsers,
    isMuted,
    isDeafened,
    speakingUsers,
    micPermission,
    hasRealMic,
    audioInputs,
    selectedDeviceId,
    rtcStatus,
    voiceError,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleDeafen,
    selectInputDevice,
    refreshAudioDevices,
  } = useVoiceStore();

  useEffect(() => {
    refreshAudioDevices();
  }, [channel.id]);

  const isThisConnected = isConnected && connectedChannelId === channel.id;
  const displayParticipants =
    (isThisConnected ? participants : serverVoiceUsers[channel.id]) || [];

  const allTiles = [...displayParticipants];
  if (isThisConnected && currentUser && !allTiles.some(p => p.user.id === currentUser.id)) {
    allTiles.unshift({
      socketId: 'self',
      user: currentUser,
      channelId: channel.id,
      isMuted,
      isDeafened,
      joinedAt: new Date().toISOString(),
    });
  }

  const statusBadge = (() => {
    if (isConnecting) {
      return { text: 'Connecting...', cls: 'bg-[#f0b232]/15 text-[#f0b232]' };
    }
    if (!isThisConnected) {
      return { text: 'Voice Lounge', cls: 'bg-[#35373c] text-[#b5bac1]' };
    }
    switch (rtcStatus) {
      case 'connected':
        return { text: 'Peer Audio Connected', cls: 'bg-[#23a559]/15 text-[#23a559]' };
      case 'negotiating':
        return { text: 'Negotiating WebRTC Peer...', cls: 'bg-[#f0b232]/15 text-[#f0b232]' };
      case 'failed':
        return { text: 'Peer Connection Failed', cls: 'bg-[#f23f43]/15 text-[#f23f43]' };
      case 'waiting_for_peers':
      default:
        return { text: 'Signaling Ready • Waiting for Peers', cls: 'bg-[#5865f2]/15 text-[#949cf7]' };
    }
  })();

  const micStatusLabel =
    micPermission === 'granted' && hasRealMic
      ? 'Mic Active'
      : micPermission === 'denied'
      ? 'Mic Permission Denied'
      : micPermission === 'unavailable' || micPermission === 'timeout'
      ? 'Listen-Only Fallback'
      : 'Mic Standby';

  return (
    <div className="flex-1 h-full flex flex-col bg-[#1e1f22] min-w-0 select-none">
      {/* Header */}
      <header className="h-12 px-4 border-b border-[#111214] bg-[#2b2d31] flex items-center justify-between shrink-0 gap-3">
        <div className="flex items-center gap-2 truncate min-w-0">
          <Volume2 className="w-5 h-5 text-[#23a559] shrink-0" />
          <h2 className="font-semibold text-white text-base shrink-0">{channel.name}</h2>
          {channel.topic && (
            <>
              <div className="w-[1px] h-4 bg-[#4e5058] mx-1 shrink-0 hidden sm:block" />
              <p className="text-xs text-[#949ba4] truncate hidden sm:block">{channel.topic}</p>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs shrink-0">
          {isThisConnected && (
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full bg-[#1e1f22] text-[#b5bac1] font-medium">
              {micStatusLabel}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold ${statusBadge.cls}`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{statusBadge.text}</span>
          </span>
        </div>
      </header>

      {/* Honest Microphone / Connection Diagnostic Banner */}
      {isThisConnected && voiceError && (
        <div className="bg-[#f0b232]/10 border-b border-[#f0b232]/30 px-4 py-2 text-xs text-[#f0b232] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{voiceError}</span>
        </div>
      )}

      {/* Participant Grid Stage */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-y-auto">
        {allTiles.length > 0 ? (
          <div className="w-full max-w-4xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {allTiles.map(participant => {
              const banner = participant.user.bannerColor || '#5865f2';
              const isSelf = participant.user.id === currentUser?.id;
              const isSpeaking =
                !participant.isMuted &&
                (speakingUsers.has(participant.socketId) || (isSelf && speakingUsers.has('self')));

              return (
                <div
                  key={participant.socketId}
                  className={`relative rounded-xl bg-[#2b2d31] border h-48 flex flex-col items-center justify-center overflow-hidden shadow-lg transition-colors ${
                    isSpeaking ? 'border-[#23a559]' : 'border-[#35373c]'
                  }`}
                >
                  <div
                    className="absolute inset-0 opacity-15 pointer-events-none"
                    style={{ backgroundColor: banner }}
                  />
                  <div
                    className={`relative w-20 h-20 rounded-full overflow-hidden border-[3px] transition-colors ${
                      participant.isMuted
                        ? 'border-[#f23f43]/70'
                        : isSpeaking
                        ? 'border-[#23a559]'
                        : 'border-[#4e5058]'
                    }`}
                  >
                    <img
                      src={
                        participant.user.avatar ||
                        'https://api.dicebear.com/7.x/bottts/svg?seed=user'
                      }
                      alt={participant.user.displayName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-3 flex items-center gap-2 z-10 px-3">
                    <span className="text-sm font-semibold text-white truncate">
                      {participant.user.displayName || participant.user.username}
                    </span>
                    {participant.isMuted && <MicOff className="w-4 h-4 text-[#f23f43] shrink-0" />}
                    {participant.isDeafened && (
                      <Headphones className="w-4 h-4 text-[#f23f43] shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] text-[#949ba4] mt-0.5">
                    {isSelf
                      ? isSpeaking
                        ? 'You • Speaking'
                        : 'You • Connected'
                      : isSpeaking
                      ? 'Speaking'
                      : 'In Voice'}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center max-w-md space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#2b2d31] flex items-center justify-center text-[#949ba4]">
              <Users className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">{channel.name}</h3>
            <p className="text-sm text-[#949ba4]">
              No one is currently in {channel.name} ({serverName}). Join to open a peer-to-peer WebRTC voice channel.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Voice Control Dock */}
      <div className="p-4 border-t border-[#111214] bg-[#232428] flex flex-wrap items-center justify-between gap-3">
        {/* Audio Input Device Selector */}
        <div className="flex items-center gap-2 text-xs text-[#b5bac1]">
          <Mic className="w-4 h-4 text-[#949ba4] shrink-0" />
          <select
            value={selectedDeviceId || ''}
            onChange={e => selectInputDevice(e.target.value)}
            disabled={audioInputs.length === 0}
            aria-label="Audio input device"
            className="bg-[#1e1f22] text-[#dbdee1] text-xs px-2.5 py-1.5 rounded border border-[#35373c] outline-none max-w-[210px] truncate cursor-pointer disabled:opacity-50"
          >
            {audioInputs.length === 0 ? (
              <option value="">Default Audio Input</option>
            ) : (
              audioInputs.map(d => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          {isThisConnected ? (
            <>
              <button
                onClick={toggleMute}
                className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                  isMuted
                    ? 'bg-[#f23f43]/20 text-[#f23f43] hover:bg-[#f23f43] hover:text-white'
                    : 'bg-[#35373c] text-white hover:bg-[#404249]'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isMuted ? 'Unmute' : 'Mute'}</span>
              </button>

              <button
                onClick={toggleDeafen}
                className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                  isDeafened
                    ? 'bg-[#f23f43]/20 text-[#f23f43] hover:bg-[#f23f43] hover:text-white'
                    : 'bg-[#35373c] text-white hover:bg-[#404249]'
                }`}
              >
                <Headphones className="w-4 h-4" />
                <span>{isDeafened ? 'Undeafen' : 'Deafen'}</span>
              </button>

              <button
                onClick={leaveVoice}
                className="px-5 py-2 rounded-lg bg-[#f23f43] hover:bg-[#d63438] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Disconnect</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => joinVoice(channel, { id: channel.serverId, name: serverName })}
              disabled={isConnecting}
              className="px-6 py-2.5 rounded-lg bg-[#23a559] hover:bg-[#1f924e] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Volume2 className="w-4 h-4" />
              <span>{isConnecting ? 'Connecting...' : 'Join Voice'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
