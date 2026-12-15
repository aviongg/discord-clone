import { Server as SocketIOServer, Socket } from 'socket.io';
import { prisma } from '../database/prisma';
import { SOCKET_EVENTS, VoiceParticipant } from '@discord-clone/shared';

// In-memory active voice channel registry: channelId -> Map<socketId, VoiceParticipant>
const voiceRooms = new Map<string, Map<string, VoiceParticipant>>();

// Map socketId -> { channelId, userId } for instant cleanup
const socketToVoiceChannel = new Map<string, { channelId: string; userId: string; serverId: string }>();

export function setupVoiceSocket(io: SocketIOServer, socket: Socket) {
  const user = socket.data.user;

  // Helper to broadcast updated participants across server
  const broadcastChannelVoiceUsers = (serverId: string, channelId: string) => {
    const room = voiceRooms.get(channelId);
    const participants = room ? Array.from(room.values()) : [];
    io.to(`server:${serverId}`).emit('voice:channel-users-updated', {
      channelId,
      participants,
    });
  };

  // 1. Join Voice Channel
  socket.on(SOCKET_EVENTS.VOICE_JOIN, async ({ channelId }: { channelId: string }) => {
    try {
      if (!user) return;

      const channel = await prisma.channel.findUnique({
        where: { id: channelId },
        include: {
          server: {
            include: { members: { where: { userId: user.id } } },
          },
        },
      });

      if (!channel || channel.type !== 'VOICE' || channel.server.members.length === 0) {
        socket.emit('voice:error', { message: 'Unauthorized or invalid voice channel' });
        return;
      }

      // If user is already in another voice channel, leave it first
      const existing = socketToVoiceChannel.get(socket.id);
      if (existing) {
        leaveVoiceInternal(io, socket, existing.channelId, existing.serverId);
      }

      // Join socket room
      socket.join(`voice:${channelId}`);

      if (!voiceRooms.has(channelId)) {
        voiceRooms.set(channelId, new Map());
      }
      const room = voiceRooms.get(channelId)!;

      const participant: VoiceParticipant = {
        socketId: socket.id,
        user: {
          id: user.id,
          username: user.username,
          email: user.email || '',
          displayName: user.displayName,
          avatar: user.avatar,
          status: 'online',
          createdAt: new Date().toISOString(),
        },
        channelId,
        isMuted: false,
        isDeafened: false,
        joinedAt: new Date().toISOString(),
      };

      room.set(socket.id, participant);
      socketToVoiceChannel.set(socket.id, { channelId, userId: user.id, serverId: channel.serverId });

      // Return current participants to joining user
      const existingParticipants = Array.from(room.values()).filter(p => p.socketId !== socket.id);
      socket.emit(SOCKET_EVENTS.VOICE_PARTICIPANTS, {
        channelId,
        participants: existingParticipants,
      });

      // Notify other peers in voice channel
      socket.to(`voice:${channelId}`).emit(SOCKET_EVENTS.VOICE_PEER_JOINED, participant);

      // Broadcast channel voice participants update to everyone in the server
      broadcastChannelVoiceUsers(channel.serverId, channelId);
    } catch (err) {
      console.error('Error in voice:join:', err);
    }
  });

  // 2. Leave Voice Channel
  socket.on(SOCKET_EVENTS.VOICE_LEAVE, ({ channelId }: { channelId: string }) => {
    const existing = socketToVoiceChannel.get(socket.id);
    if (existing) {
      leaveVoiceInternal(io, socket, existing.channelId, existing.serverId);
    }
  });

  // 3. WebRTC Offer Relay (Peer A -> Server -> Peer B)
  socket.on(SOCKET_EVENTS.VOICE_OFFER, ({ toSocketId, offer }: { toSocketId: string; offer: any }) => {
    io.to(toSocketId).emit(SOCKET_EVENTS.VOICE_OFFER, {
      fromSocketId: socket.id,
      fromUser: user,
      offer,
    });
  });

  // 4. WebRTC Answer Relay (Peer B -> Server -> Peer A)
  socket.on(SOCKET_EVENTS.VOICE_ANSWER, ({ toSocketId, answer }: { toSocketId: string; answer: any }) => {
    io.to(toSocketId).emit(SOCKET_EVENTS.VOICE_ANSWER, {
      fromSocketId: socket.id,
      fromUser: user,
      answer,
    });
  });

  // 5. ICE Candidate Relay
  socket.on(SOCKET_EVENTS.VOICE_ICE_CANDIDATE, ({ toSocketId, candidate }: { toSocketId: string; candidate: any }) => {
    io.to(toSocketId).emit(SOCKET_EVENTS.VOICE_ICE_CANDIDATE, {
      fromSocketId: socket.id,
      candidate,
    });
  });

  // 6. Voice State (Mute / Deafen toggle)
  socket.on(SOCKET_EVENTS.VOICE_STATE, ({ channelId, isMuted, isDeafened }: { channelId: string; isMuted: boolean; isDeafened: boolean }) => {
    const room = voiceRooms.get(channelId);
    if (room && room.has(socket.id)) {
      const p = room.get(socket.id)!;
      p.isMuted = isMuted;
      p.isDeafened = isDeafened;
      io.to(`voice:${channelId}`).emit(SOCKET_EVENTS.VOICE_STATE, {
        channelId,
        userId: user.id,
        socketId: socket.id,
        isMuted,
        isDeafened,
      });

      const existing = socketToVoiceChannel.get(socket.id);
      if (existing) {
        broadcastChannelVoiceUsers(existing.serverId, channelId);
      }
    }
  });

  // 7. Speaking activity indicator broadcast (driven by real client AnalyserNode volume)
  socket.on('voice:speaking', ({ channelId, isSpeaking }: { channelId: string; isSpeaking: boolean }) => {
    const existing = socketToVoiceChannel.get(socket.id);
    if (!existing || existing.channelId !== channelId) return;
    socket.to(`voice:${channelId}`).emit('voice:speaking', {
      channelId,
      socketId: socket.id,
      userId: user?.id,
      isSpeaking: Boolean(isSpeaking),
    });
  });

  // Disconnect cleanup hook
  socket.on('disconnect', () => {
    const existing = socketToVoiceChannel.get(socket.id);
    if (existing) {
      leaveVoiceInternal(io, socket, existing.channelId, existing.serverId);
    }
  });
}

function leaveVoiceInternal(io: SocketIOServer, socket: Socket, channelId: string, serverId: string) {
  const user = socket.data.user;
  socket.leave(`voice:${channelId}`);
  socketToVoiceChannel.delete(socket.id);

  const room = voiceRooms.get(channelId);
  if (room) {
    room.delete(socket.id);
    if (room.size === 0) {
      voiceRooms.delete(channelId);
    }
  }

  // Notify voice room participants
  io.to(`voice:${channelId}`).emit(SOCKET_EVENTS.VOICE_PEER_LEFT, {
    channelId,
    userId: user?.id,
    socketId: socket.id,
  });

  // Update server sidebar
  const remaining = room ? Array.from(room.values()) : [];
  io.to(`server:${serverId}`).emit('voice:channel-users-updated', {
    channelId,
    participants: remaining,
  });
}

export function getChannelVoiceParticipants(channelId: string): VoiceParticipant[] {
  const room = voiceRooms.get(channelId);
  return room ? Array.from(room.values()) : [];
}
