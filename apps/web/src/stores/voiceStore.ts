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
  speakingUsers: Set<string>; // socketIds speaking

  joinVoice: (channel: { id: string; name: string }, server: { id: string; name: string }) => Promise<void>;
  leaveVoice: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;
  fetchChannelParticipants: (channelId: string) => Promise<void>;
  initVoiceSocketListeners: () => void;
}

// Internal connection references outside react state to avoid re-renders
let localStream: MediaStream | null = null;
const peers = new Map<string, RTCPeerConnection>();
const audioElements = new Map<string, HTMLAudioElement>();
let listenersInitialized = false;

// Helper to obtain audio stream or synthetic silent stream if mic unavailable or slow
async function getMediaStream(): Promise<MediaStream> {
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const stream = await Promise.race<MediaStream | null>([
        navigator.mediaDevices.getUserMedia({ audio: true, video: false }),
        new Promise<null>(resolve => setTimeout(() => resolve(null), 1500)),
      ]);
      if (stream) return stream;
      console.warn('Microphone prompt/acquisition timed out, falling back to synthetic audio stream');
    }
  } catch (err) {
    console.warn('Microphone access unavailable or denied, falling back to synthetic audio stream:', err);
  }

  // Fallback synthetic silent stream (safe for CI, headless browsers, or no mic)
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const destination = audioCtx.createMediaStreamDestination();
    return destination.stream;
  } catch (err) {
    console.warn('AudioContext fallback failed, creating empty MediaStream:', err);
    return new MediaStream();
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

  initVoiceSocketListeners: () => {
    if (listenersInitialized) return;
    listenersInitialized = true;
    const socket = getSocket();

    // 1. Initial participant list after joining
    socket.on(SOCKET_EVENTS.VOICE_PARTICIPANTS, async ({ channelId, participants }: { channelId: string; participants: VoiceParticipant[] }) => {
      set({ participants });
      // As the new joiner, initiate offer to all existing participants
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
        return { participants: [...state.participants, participant] };
      });
    });

    // 3. Peer left
    socket.on(SOCKET_EVENTS.VOICE_PEER_LEFT, ({ socketId }: { socketId: string }) => {
      cleanupPeer(socketId);
      set(state => ({
        participants: state.participants.filter(p => p.socketId !== socketId),
      }));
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

    // 8. Server-wide voice channel participant updates
    socket.on('voice:channel-users-updated', ({ channelId, participants }: { channelId: string; participants: VoiceParticipant[] }) => {
      set(state => ({
        serverVoiceUsers: {
          ...state.serverVoiceUsers,
          [channelId]: participants,
        },
      }));
    });
  },

  joinVoice: async (channel, server) => {
    const socket = getSocket();
    get().initVoiceSocketListeners();

    // Leave any currently connected channel first
    if (get().isConnected) {
      get().leaveVoice();
    }

    set({ isConnecting: true });

    try {
      // 1. Get audio stream
      localStream = await getMediaStream();

      // Apply initial mute state
      const { isMuted } = get();
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !isMuted;
      });

      // 2. Join voice channel socket room
      socket.emit(SOCKET_EVENTS.VOICE_JOIN, { channelId: channel.id });

      set({
        isConnected: true,
        isConnecting: false,
        channelId: channel.id,
        channelName: channel.name,
        serverId: server.id,
        serverName: server.name,
      });
    } catch (err) {
      console.error('Failed to join voice channel:', err);
      set({ isConnecting: false });
    }
  },

  leaveVoice: () => {
    const { channelId } = get();
    const socket = getSocket();

    if (channelId) {
      socket.emit(SOCKET_EVENTS.VOICE_LEAVE, { channelId });
    }

    // Stop local tracks
    if (localStream) {
      localStream.getTracks().forEach(t => t.stop());
      localStream = null;
    }

    // Close all peer connections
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
    // If deafening, also mute; if undeafening, preserve previous mute state
    const newMuted = newDeafened ? true : isMuted;

    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !newMuted;
      });
    }

    // Mute/unmute all remote audio elements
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

  // Add local audio tracks to peer connection
  if (localStream) {
    localStream.getAudioTracks().forEach(track => {
      pc!.addTrack(track, localStream!);
    });
  }

  // Handle ICE candidates
  pc.onicecandidate = event => {
    if (event.candidate) {
      socket.emit(SOCKET_EVENTS.VOICE_ICE_CANDIDATE, {
        toSocketId: targetSocketId,
        candidate: event.candidate,
      });
    }
  };

  // Handle remote track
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
    if (pc?.connectionState === 'disconnected' || pc?.connectionState === 'failed' || pc?.connectionState === 'closed') {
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
