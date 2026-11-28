import { prisma } from '../../database/prisma';
import { CreateFocusRoomInput, FocusRoomActionInput, FOCUS_PRESETS } from '@discord-clone/shared';

export class FocusService {
  static async getServerFocusRooms(serverId: string, userId: string) {
    const isMember = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId } },
    });
    if (!isMember) {
      throw new Error('Access denied to server focus rooms');
    }

    const rooms = await prisma.focusRoom.findMany({
      where: { serverId },
      include: {
        host: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            status: true,
            email: true,
            createdAt: true,
          },
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
                status: true,
                email: true,
                createdAt: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return rooms.map(this.calculateAuthoritativeState);
  }

  static async createFocusRoom(serverId: string, userId: string, data: CreateFocusRoomInput) {
    const isMember = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId } },
    });
    if (!isMember) {
      throw new Error('Access denied');
    }

    const room = await prisma.focusRoom.create({
      data: {
        serverId,
        hostId: userId,
        name: data.name,
        description: data.description,
        phase: 'IDLE',
        durationSeconds: FOCUS_PRESETS.FOCUS_DURATION,
        remainingSeconds: FOCUS_PRESETS.FOCUS_DURATION,
        isPaused: false,
        participants: {
          create: { userId },
        },
      },
      include: {
        host: {
          select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true },
        },
        participants: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true } },
          },
        },
      },
    });

    return this.calculateAuthoritativeState(room);
  }

  static async getFocusRoom(roomId: string, userId: string) {
    const room = await prisma.focusRoom.findUnique({
      where: { id: roomId },
      include: {
        server: {
          include: { members: { where: { userId } } },
        },
        host: {
          select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true },
        },
        participants: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true } },
          },
        },
      },
    });

    if (!room || room.server.members.length === 0) {
      throw new Error('Focus room not found or access denied');
    }

    return this.calculateAuthoritativeState(room);
  }

  static async joinFocusRoom(roomId: string, userId: string) {
    const room = await prisma.focusRoom.findUnique({
      where: { id: roomId },
      include: {
        server: {
          include: { members: { where: { userId } } },
        },
      },
    });

    if (!room || room.server.members.length === 0) {
      throw new Error('Focus room not found or access denied');
    }

    await prisma.focusParticipant.upsert({
      where: { roomId_userId: { roomId, userId } },
      create: { roomId, userId },
      update: {},
    });

    return this.getFocusRoom(roomId, userId);
  }

  static async leaveFocusRoom(roomId: string, userId: string) {
    const room = await prisma.focusRoom.findUnique({
      where: { id: roomId },
      include: {
        server: {
          include: { members: { where: { userId } } },
        },
      },
    });

    if (!room || room.server.members.length === 0) {
      throw new Error('Focus room not found or access denied');
    }

    await prisma.focusParticipant.deleteMany({
      where: { roomId, userId },
    });

    return this.getFocusRoom(roomId, userId);
  }

  static async handleAction(roomId: string, userId: string, input: FocusRoomActionInput) {
    const room = await prisma.focusRoom.findUnique({
      where: { id: roomId },
      include: {
        server: {
          include: { members: { where: { userId } } },
        },
      },
    });

    if (!room || room.server.members.length === 0) {
      throw new Error('Focus room not found or access denied');
    }

    const now = new Date();
    let updatedData: any = {};

    switch (input.action) {
      case 'START': {
        const phase = input.phase || (room.phase === 'IDLE' ? 'FOCUS' : room.phase);
        let durationSeconds = room.durationSeconds;
        if (input.durationMinutes) {
          durationSeconds = input.durationMinutes * 60;
        } else if (phase === 'FOCUS') {
          durationSeconds = FOCUS_PRESETS.FOCUS_DURATION;
        } else if (phase === 'SHORT_BREAK') {
          durationSeconds = FOCUS_PRESETS.SHORT_BREAK;
        } else if (phase === 'LONG_BREAK') {
          durationSeconds = FOCUS_PRESETS.LONG_BREAK;
        }

        const endsAt = new Date(now.getTime() + durationSeconds * 1000);
        updatedData = {
          phase,
          durationSeconds,
          remainingSeconds: durationSeconds,
          isPaused: false,
          startedAt: now,
          endsAt,
        };
        break;
      }
      case 'PAUSE': {
        if (!room.isPaused && room.endsAt) {
          const remainingSeconds = Math.max(0, Math.round((new Date(room.endsAt).getTime() - now.getTime()) / 1000));
          updatedData = {
            isPaused: true,
            remainingSeconds,
            endsAt: null,
          };
        }
        break;
      }
      case 'RESUME': {
        if (room.isPaused) {
          const endsAt = new Date(now.getTime() + room.remainingSeconds * 1000);
          updatedData = {
            isPaused: false,
            startedAt: now,
            endsAt,
          };
        }
        break;
      }
      case 'SKIP': {
        // Transition to next phase
        let nextPhase = 'SHORT_BREAK';
        let nextCompleted = room.completedSessionsCount;

        if (room.phase === 'FOCUS') {
          nextCompleted += 1;
          nextPhase = nextCompleted % FOCUS_PRESETS.SESSIONS_BEFORE_LONG_BREAK === 0 ? 'LONG_BREAK' : 'SHORT_BREAK';
          await prisma.focusSession.create({
            data: {
              roomId,
              phase: 'FOCUS',
              durationMinutes: Math.round(room.durationSeconds / 60),
            },
          });
        } else {
          nextPhase = 'FOCUS';
        }

        const durationSeconds = nextPhase === 'FOCUS'
          ? FOCUS_PRESETS.FOCUS_DURATION
          : nextPhase === 'SHORT_BREAK'
            ? FOCUS_PRESETS.SHORT_BREAK
            : FOCUS_PRESETS.LONG_BREAK;

        const endsAt = new Date(now.getTime() + durationSeconds * 1000);
        updatedData = {
          phase: nextPhase,
          durationSeconds,
          remainingSeconds: durationSeconds,
          isPaused: false,
          startedAt: now,
          endsAt,
          completedSessionsCount: nextCompleted,
        };
        break;
      }
      case 'RESET': {
        updatedData = {
          phase: 'IDLE',
          durationSeconds: FOCUS_PRESETS.FOCUS_DURATION,
          remainingSeconds: FOCUS_PRESETS.FOCUS_DURATION,
          isPaused: false,
          startedAt: null,
          endsAt: null,
        };
        break;
      }
    }

    await prisma.focusRoom.update({
      where: { id: roomId },
      data: updatedData,
    });

    return this.getFocusRoom(roomId, userId);
  }

  // Server-authoritative timer reconciliation
  private static calculateAuthoritativeState(room: any) {
    if (room.phase !== 'IDLE' && !room.isPaused && room.endsAt) {
      const now = Date.now();
      const end = new Date(room.endsAt).getTime();
      const remainingSeconds = Math.max(0, Math.round((end - now) / 1000));

      return {
        ...room,
        remainingSeconds,
      };
    }
    return room;
  }
}
