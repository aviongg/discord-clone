import { create } from 'zustand';
import { VoiceParticipant, SOCKET_EVENTS } from '@discord-clone/shared';
import { getSocket } from '../services/socket';
import { apiRequest } from '../services/api';

// STUN servers for WebRTC peer connection
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export type MicPermissionState = 'unknown' | 'granted' | 'denied' | 'unavailable' | 'timeout';
export type RtcPeerSummaryState = 'idle' | 'waiting_for_peers' | 'negotiating' | 'connected' | 'failed';

export interface AudioDeviceOption {
  deviceId: string;
  label: string;
}

interface VoiceStoreState {
  isConnected: boolean;
  isConnecting: boolean;
  channelId: string | null;
  channelName: string | null;
  serverId: string | null;
  serverName: string | null;
  participants: VoiceParticipant[];
  serverVoiceUsers: Record<string, VoiceParticipant[]>; // channelId -> VoiceParticipant[]
  isMuted: boolean;
  isDeafened: boolean;
  speakingUsers: Set<string>; // socketIds or 'self'
  micPermission: MicPermissionState;
  hasRealMic: boolean;
  audioInputs: AudioDeviceOption[];
  selectedDeviceId: string | null;
  rtcStatus: RtcPeerSummaryState;
  peerConnectionStates: Record<string, string>;
  voiceError: string | null;

  joinVoice: (channel: { id: string; name: string }, server: { id: string; name: string }) => Promise<void>;
  leaveVoice: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;
  selectInputDevice: (deviceId: string) => Promise<void>;
  refreshAudioDevices: () => Promise<void>;
  fetchChannelParticipants: (channelId: string) => Promise<void>;
  initVoiceSocketListeners: () => void;
  clearVoiceError: () => void;
}

// Internal connection references outside React state to avoid unnecessary re-renders
let localStream: MediaStream | null = null;
const peers = new Map<string, RTCPeerConnection>();
const audioElements = new Map<string, HTMLAudioElement>();
let listenersInitialized = false;
let localAnalyserCtx: AudioContext | null = null;
let localMeterInterval: ReturnType<typeof setInterval> | null = null;
let lastLocalSpeaking = false;

function computeRtcStatus(
  isSignalingConnected: boolean,
  peerStates: Record<string, string>
): RtcPeerSummaryState {
  if (!isSignalingConnected) return 'idle';
  const entries = Object.values(peerStates);
  if (entries.length === 0) return 'waiting_for_peers';
  if (entries.some(s => s === 'connected')) return 'connected';
  if (entries.some(s => s === 'connecting' || s === 'new')) return 'negotiating';
  if (entries.every(s => s === 'failed' || s === 'closed' || s === 'disconnected')) return 'failed';
  return 'negotiating';
}

function stopLocalMeter() {
  if (localMeterInterval) {
    clearInterval(localMeterInterval);
    localMeterInterval = null;
  }
  if (localAnalyserCtx) {
    localAnalyserCtx.close().catch(() => {});
    localAnalyserCtx = null;
  }
  lastLocalSpeaking = false;
}

function startLocalMeter(stream: MediaStream, socket: ReturnType<typeof getSocket>, get: any, set: any) {
  stopLocalMeter();
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx || stream.getAudioTracks().length === 0) return;
    const ctx = new AudioCtx();
    localAnalyserCtx = ctx;
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    localMeterInterval = setInterval(() => {
      const { isConnected, isMuted, channelId } = get();
      if (!isConnected || !channelId) return;

      let speaking = false;
      if (!isMuted) {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        speaking = avg > 12;
      }

      if (speaking !== lastLocalSpeaking) {
        lastLocalSpeaking = speaking;
        set((state: VoiceStoreState) => {
          const next = new Set(state.speakingUsers);
          if (speaking) {
            if (socket.id) next.add(socket.id);
            next.add('self');
          } else {
            if (socket.id) next.delete(socket.id);
            next.delete('self');
          }
          return { speakingUsers: next };
        });
        socket.emit('voice:speaking', { channelId, isSpeaking: speaking });
      }
    }, 150);
  } catch (_) {}
}

async function enumerateMicrophones(): Promise<AudioDeviceOption[]> {
  try {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter(d => d.kind === 'audioinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Microphone ${idx + 1}`,
      }));
  } catch {
    return [];
  }
}

async function acquireAudioStream(deviceId?: string | null): Promise<{
  stream: MediaStream;
  permission: MicPermissionState;
  hasRealMic: boolean;
  error: string | null;
}> {
  if (!navigator.mediaDevices?.getUserMedia) {
    const fallbackCtx = (() => {
      try {
        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        return new Ctx().createMediaStreamDestination().stream;
      } catch {
        return new MediaStream();
      }
    })();
    return {
      stream: fallbackCtx,
      permission: 'unavailable',
      hasRealMic: false,
      error: 'Browser mediaDevices API unavailable. Joined listen-only/synthetic session.',
    };
  }

  try {
    const audioConstraint: MediaTrackConstraints | boolean = deviceId
      ? { deviceId: { exact: deviceId } }
      : true;
    const stream = await Promise.race<MediaStream | null>([
      navigator.mediaDevices.getUserMedia({ audio: audioConstraint, video: false }),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 2000)),
    ]);

    if (stream) {
      return {
        stream,
        permission: 'granted',
        hasRealMic: true,
        error: null,
      };
    }

    const fallback = new (window.AudioContext || (window as any).webkitAudioContext)()
      .createMediaStreamDestination().stream;
    return {
      stream: fallback,
      permission: 'timeout',
      hasRealMic: false,
      error: 'Microphone prompt timed out; joined in listen-only synthetic fallback mode.',
    };
  } catch (err: any) {
    const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
    const permission: MicPermissionState = denied ? 'denied' : 'unavailable';
    const message = denied
      ? 'Microphone permission was denied in your browser. Enable mic permissions to transmit voice.'
      : `No usable microphone detected (${err?.message || 'device error'}). Joined listen-only.`;
    let fallback: MediaStream;
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      fallback = new Ctx().createMediaStreamDestination().stream;
    } catch {
      fallback = new MediaStream();
    }
    return { stream: fallback, permission, hasRealMic: false, error: message };
  }
}

export const useVoiceStore = create<VoiceStoreState>((set, get) => ({
  isConnected: false,
  isConnecting: false,
  channelId: null,
  channelName: null,
  serverId: null,
  serverName: null,
  participants: [],
  serverVoiceUsers: {},
  isMuted: false,
  isDeafened: false,
  speakingUsers: new Set(),
  micPermission: 'unknown',
  hasRealMic: false,
  audioInputs: [],
  selectedDeviceId: null,
  rtcStatus: 'idle',
  peerConnectionStates: {},
  voiceError: null,

  clearVoiceError: () => set({ voiceError: null }),

  refreshAudioDevices: async () => {
    const audioInputs = await enumerateMicrophones();
    set(state => {
      const stillPresent =
        !state.selectedDeviceId || audioInputs.some(d => d.deviceId === state.selectedDeviceId);
      return {
        audioInputs,
        selectedDeviceId: stillPresent ? state.selectedDeviceId : audioInputs[0]?.deviceId || null,
        ...(state.isConnected && state.selectedDeviceId && !stillPresent
          ? { voiceError: 'Selected audio input device was disconnected.' }
          : {}),
      };
    });
  },

  initVoiceSocketListeners: () => {
    if (listenersInitialized) return;
    listenersInitialized = true;
    const socket = getSocket();

    // Clean disconnect on page refresh or tab close
    window.addEventListener('beforeunload', () => {
      const chId = get().channelId;
      if (chId) {
        socket.emit(SOCKET_EVENTS.VOICE_LEAVE, { channelId: chId });
      }
    });

    if (navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', () => {
        get().refreshAudioDevices();
      });
    }

    // Re-sync voice state if Socket.IO reconnects
    socket.on('disconnect', () => {
      if (get().isConnected) {
        set({ rtcStatus: 'idle', voiceError: 'Socket connection lost. Reconnecting voice signaling...' });
      }
    });

    // 1. Initial participant list after joining
    socket.on(SOCKET_EVENTS.VOICE_PARTICIPANTS, async ({ participants }: { channelId: string; participants: VoiceParticipant[] }) => {
      set({
        participants,
        rtcStatus: participants.some(p => p.socketId !== socket.id) ? 'negotiating' : 'waiting_for_peers',
      });
      for (const peer of participants) {
        if (peer.socketId !== socket.id) {
          await createPeerConnectionAndOffer(peer.socketId, socket, set, get);
        }
      }
    });

    // 2. Peer joined
    socket.on(SOCKET_EVENTS.VOICE_PEER_JOINED, (participant: VoiceParticipant) => {
      set(state => {
        if (state.participants.some(p => p.socketId === participant.socketId)) return state;
        return {
          participants: [...state.participants, participant],
          rtcStatus:
            state.rtcStatus === 'waiting_for_peers' ? 'negotiating' : state.rtcStatus,
        };
      });
    });

    // 3. Peer left
    socket.on(SOCKET_EVENTS.VOICE_PEER_LEFT, ({ socketId }: { socketId: string }) => {
      cleanupPeer(socketId);
      set(state => {
        const nextStates = { ...state.peerConnectionStates };
        delete nextStates[socketId];
        const nextSpeaking = new Set(state.speakingUsers);
        nextSpeaking.delete(socketId);
        return {
          participants: state.participants.filter(p => p.socketId !== socketId),
          peerConnectionStates: nextStates,
          speakingUsers: nextSpeaking,
          rtcStatus: computeRtcStatus(state.isConnected, nextStates),
        };
      });
    });

    // 4. WebRTC Offer received
    socket.on(SOCKET_EVENTS.VOICE_OFFER, async ({ fromSocketId, offer }: { fromSocketId: string; offer: RTCSessionDescriptionInit }) => {
      const pc = getOrCreatePeerConnection(fromSocketId, socket, set, get);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit(SOCKET_EVENTS.VOICE_ANSWER, { toSocketId: fromSocketId, answer });
      } catch (err) {
        console.error('Error handling voice offer:', err);
      }
    });

    // 5. WebRTC Answer received
    socket.on(SOCKET_EVENTS.VOICE_ANSWER, async ({ fromSocketId, answer }: { fromSocketId: string; answer: RTCSessionDescriptionInit }) => {
      const pc = peers.get(fromSocketId);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (err) {
          console.error('Error setting remote description for answer:', err);
        }
      }
    });

    // 6. ICE candidate received
    socket.on(SOCKET_EVENTS.VOICE_ICE_CANDIDATE, async ({ fromSocketId, candidate }: { fromSocketId: string; candidate: RTCIceCandidateInit }) => {
      const pc = peers.get(fromSocketId);
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      }
    });

    // 7. Peer mute/deafen voice state
    socket.on(SOCKET_EVENTS.VOICE_STATE, ({ socketId, isMuted, isDeafened }: { socketId: string; isMuted: boolean; isDeafened: boolean }) => {
      set(state => ({
        participants: state.participants.map(p =>
          p.socketId === socketId ? { ...p, isMuted, isDeafened } : p
        ),
      }));
    });

    // 8. Speaking activity indicator
    socket.on('voice:speaking', ({ socketId, isSpeaking }: { socketId: string; isSpeaking: boolean }) => {
      set(state => {
        const next = new Set(state.speakingUsers);
        if (isSpeaking) next.add(socketId);
        else next.delete(socketId);
        return { speakingUsers: next };
      });
    });

    // 9. Server-wide voice channel participant updates
    socket.on('voice:channel-users-updated', ({ channelId, participants }: { channelId: string; participants: VoiceParticipant[] }) => {
      set(state => ({
        serverVoiceUsers: {
          ...state.serverVoiceUsers,
          [channelId]: participants,
        },
      }));
    });

    // 10. Expose peer diagnostics for automated verification
    (window as any).__voiceDiagnostics = async () => {
      const results: Record<string, any> = {};
      for (const [sid, pc] of peers.entries()) {
        const stats = await pc.getStats();
        const rtp: any[] = [];
        stats.forEach(report => {
          if (report.type === 'outbound-rtp' || report.type === 'inbound-rtp') {
            rtp.push({
              type: report.type,
              kind: report.kind,
              bytesSent: (report as any).bytesSent,
              bytesReceived: (report as any).bytesReceived,
              packetsSent: (report as any).packetsSent,
              packetsReceived: (report as any).packetsReceived,
            });
          }
        });
        results[sid] = {
          connectionState: pc.connectionState,
          iceConnectionState: pc.iceConnectionState,
          rtp,
        };
      }
      return {
        isConnected: get().isConnected,
        rtcStatus: get().rtcStatus,
        micPermission: get().micPermission,
        hasRealMic: get().hasRealMic,
        peers: results,
      };
    };
  },

  joinVoice: async (channel, server) => {
    const socket = getSocket();
    get().initVoiceSocketListeners();

    if (get().isConnected) {
      get().leaveVoice();
    }

    set({ isConnecting: true, voiceError: null });

    try {
      const { selectedDeviceId, isMuted } = get();
      const acquired = await acquireAudioStream(selectedDeviceId);
      localStream = acquired.stream;

      // Monitor device list & handle unexpected track ended
      const inputs = await enumerateMicrophones();
      const activeTrack = localStream.getAudioTracks()[0];
      const activeDeviceId = activeTrack?.getSettings?.().deviceId || selectedDeviceId || inputs[0]?.deviceId || null;

      if (activeTrack) {
        activeTrack.enabled = !isMuted;
        activeTrack.onended = () => {
          set({ voiceError: 'Audio input track ended unexpectedly (microphone unplugged).' });
        };
      }

      startLocalMeter(localStream, socket, get, set);

      socket.emit(SOCKET_EVENTS.VOICE_JOIN, { channelId: channel.id });

      set({
        isConnected: true,
        isConnecting: false,
        channelId: channel.id,
        channelName: channel.name,
        serverId: server.id,
        serverName: server.name,
        micPermission: acquired.permission,
        hasRealMic: acquired.hasRealMic,
        audioInputs: inputs,
        selectedDeviceId: activeDeviceId,
        voiceError: acquired.error,
        rtcStatus: 'waiting_for_peers',
        peerConnectionStates: {},
      });
    } catch (err: any) {
      console.error('Failed to join voice channel:', err);
      set({
        isConnecting: false,
        rtcStatus: 'failed',
        voiceError: err?.message || 'Failed to initialize voice session.',
      });
    }
  },

  selectInputDevice: async (deviceId: string) => {
    set({ selectedDeviceId: deviceId });
    if (!get().isConnected) return;

    const acquired = await acquireAudioStream(deviceId);
    const oldStream = localStream;
    localStream = acquired.stream;
    const newTrack = localStream.getAudioTracks()[0];
    if (newTrack) {
      newTrack.enabled = !get().isMuted;
    }

    // Replace sender track cleanly across all live RTCPeerConnections
    for (const pc of peers.values()) {
      const sender = pc.getSenders().find(s => s.track?.kind === 'audio');
      if (sender && newTrack) {
        await sender.replaceTrack(newTrack).catch(() => {});
      }
    }

    if (oldStream) {
      oldStream.getTracks().forEach(t => t.stop());
    }
    startLocalMeter(localStream, getSocket(), get, set);
    set({
      micPermission: acquired.permission,
      hasRealMic: acquired.hasRealMic,
      voiceError: acquired.error,
    });
  },

  leaveVoice: () => {
    const { channelId } = get();
    const socket = getSocket();

    if (channelId) {
      socket.emit(SOCKET_EVENTS.VOICE_LEAVE, { channelId });
    }

    stopLocalMeter();

    if (localStream) {
      localStream.getTracks().forEach(t => t.stop());
      localStream = null;
    }

    for (const [socketId] of peers.entries()) {
      cleanupPeer(socketId);
    }
    peers.clear();
    audioElements.clear();

    set({
      isConnected: false,
      isConnecting: false,
      channelId: null,
      channelName: null,
      serverId: null,
      serverName: null,
      participants: [],
      speakingUsers: new Set(),
      rtcStatus: 'idle',
      peerConnectionStates: {},
      voiceError: null,
    });
  },

  toggleMute: () => {
    const { isMuted, channelId } = get();
    const newMuted = !isMuted;

    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !newMuted;
      });
    }

    set({ isMuted: newMuted });

    if (channelId) {
      const socket = getSocket();
      socket.emit(SOCKET_EVENTS.VOICE_STATE, {
        channelId,
        isMuted: newMuted,
        isDeafened: get().isDeafened,
      });
    }
  },

  toggleDeafen: () => {
    const { isDeafened, isMuted, channelId } = get();
    const newDeafened = !isDeafened;
    const newMuted = newDeafened ? true : isMuted;

    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !newMuted;
      });
    }

    audioElements.forEach(audio => {
      audio.muted = newDeafened;
    });

    set({ isDeafened: newDeafened, isMuted: newMuted });

    if (channelId) {
      const socket = getSocket();
      socket.emit(SOCKET_EVENTS.VOICE_STATE, {
        channelId,
        isMuted: newMuted,
        isDeafened: newDeafened,
      });
    }
  },

  fetchChannelParticipants: async (channelId: string) => {
    try {
      const participants = await apiRequest<VoiceParticipant[]>(`/api/channels/${channelId}/voice-participants`);
      set(state => ({
        serverVoiceUsers: {
          ...state.serverVoiceUsers,
          [channelId]: participants,
        },
      }));
    } catch (_) {}
  },
}));

function getOrCreatePeerConnection(
  targetSocketId: string,
  socket: ReturnType<typeof getSocket>,
  set: any,
  get: any
): RTCPeerConnection {
  let pc = peers.get(targetSocketId);
  if (pc) return pc;

  pc = new RTCPeerConnection(RTC_CONFIG);
  peers.set(targetSocketId, pc);

  if (localStream) {
    localStream.getAudioTracks().forEach(track => {
      pc!.addTrack(track, localStream!);
    });
  }

  pc.onicecandidate = event => {
    if (event.candidate) {
      socket.emit(SOCKET_EVENTS.VOICE_ICE_CANDIDATE, {
        toSocketId: targetSocketId,
        candidate: event.candidate,
      });
    }
  };

  pc.ontrack = event => {
    let audio = audioElements.get(targetSocketId);
    if (!audio) {
      audio = new Audio();
      audio.autoplay = true;
      audioElements.set(targetSocketId, audio);
    }
    audio.srcObject = event.streams[0];
    audio.muted = get().isDeafened;
    audio.play().catch(e => console.warn('Autoplay prevented for remote audio:', e));
  };

  pc.onconnectionstatechange = () => {
    const connState = pc?.connectionState || 'new';
    set((state: VoiceStoreState) => {
      const nextStates = { ...state.peerConnectionStates, [targetSocketId]: connState };
      return {
        peerConnectionStates: nextStates,
        rtcStatus: computeRtcStatus(state.isConnected, nextStates),
        ...(connState === 'failed'
          ? { voiceError: 'WebRTC peer audio connection failed (ICE/NAT unreachable).' }
          : {}),
      };
    });

    if (connState === 'failed' || connState === 'closed') {
      cleanupPeer(targetSocketId);
    }
  };

  return pc;
}

async function createPeerConnectionAndOffer(
  targetSocketId: string,
  socket: ReturnType<typeof getSocket>,
  set: any,
  get: any
) {
  const pc = getOrCreatePeerConnection(targetSocketId, socket, set, get);
  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit(SOCKET_EVENTS.VOICE_OFFER, {
      toSocketId: targetSocketId,
      offer,
    });
  } catch (err) {
    console.error('Failed to create WebRTC offer:', err);
  }
}

function cleanupPeer(socketId: string) {
  const pc = peers.get(socketId);
  if (pc) {
    pc.close();
    peers.delete(socketId);
  }
  const audio = audioElements.get(socketId);
  if (audio) {
    audio.srcObject = null;
    audio.remove();
    audioElements.delete(socketId);
  }
}
