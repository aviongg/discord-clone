import { prisma } from '../../database/prisma';
import { CreateServerInput, CreateChannelInput } from '@discord-clone/shared';

export class ServerService {
  static async getUserServers(userId: string) {
    const members = await prisma.serverMember.findMany({
      where: { userId },
      include: {
        server: {
          include: {
            channels: {
              orderBy: { position: 'asc' },
            },
            categories: {
              orderBy: { position: 'asc' },
              include: {
                channels: { orderBy: { position: 'asc' } },
              },
            },
            _count: {
              select: { members: true },
            },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return members.map(m => ({
      ...m.server,
      currentUserRole: m.role,
      membersCount: m.server._count.members,
    }));
  }

  static async createServer(userId: string, data: CreateServerInput) {
    const server = await prisma.server.create({
      data: {
        name: data.name,
        description: data.description,
        icon: data.icon,
        ownerId: userId,
        members: {
          create: {
            userId,
            role: 'OWNER',
          },
        },
        categories: {
          create: [
            { name: 'TEXT CHANNELS', position: 0 },
            { name: 'VOICE CHANNELS', position: 1 },
            { name: 'FOCUS ROOMS', position: 2 },
          ],
        },
      },
      include: {
        categories: true,
      },
    });

    // Create default general channel
    const textCat = server.categories.find(c => c.name === 'TEXT CHANNELS');
    await prisma.channel.create({
      data: {
        serverId: server.id,
        categoryId: textCat?.id,
        name: 'general',
        type: 'TEXT',
        topic: 'General discussion for everyone',
        position: 0,
      },
    });

    return this.getServerById(server.id, userId);
  }

  static async getServerById(serverId: string, userId: string) {
    const membership = await prisma.serverMember.findUnique({
      where: {
        serverId_userId: { serverId, userId },
      },
    });

    if (!membership) {
      throw new Error('Access denied: You are not a member of this server');
    }

    const server = await prisma.server.findUnique({
      where: { id: serverId },
      include: {
        channels: {
          orderBy: { position: 'asc' },
        },
        categories: {
          orderBy: { position: 'asc' },
          include: {
            channels: { orderBy: { position: 'asc' } },
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                email: true,
                displayName: true,
                avatar: true,
                status: true,
                customStatus: true,
                bannerColor: true,
                bio: true,
                createdAt: true,
              },
            },
          },
        },
        focusRooms: {
          orderBy: { createdAt: 'asc' },
          include: {
            host: {
              select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true },
            },
            participants: {
              include: {
                user: {
                  select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true },
                },
              },
            },
          },
        },
        _count: {
          select: { members: true },
        },
      },
    });

    if (!server) {
      throw new Error('Server not found');
    }

    const now = Date.now();
    const normalizedFocusRooms = server.focusRooms.map(room => {
      if (room.phase !== 'IDLE' && !room.isPaused && room.endsAt) {
        const end = new Date(room.endsAt).getTime();
        return {
          ...room,
          remainingSeconds: Math.max(0, Math.round((end - now) / 1000)),
        };
      }
      return room;
    });

    return {
      ...server,
      focusRooms: normalizedFocusRooms,
      currentUserRole: membership.role,
      membersCount: server._count.members,
    };
  }

  static async getServerChannels(serverId: string, userId: string) {
    await this.ensureMember(serverId, userId);
    return prisma.channel.findMany({
      where: { serverId },
      orderBy: { position: 'asc' },
    });
  }

  static async createChannel(serverId: string, userId: string, data: CreateChannelInput) {
    const member = await this.ensureMember(serverId, userId);
    if (member.role === 'MEMBER') {
      throw new Error('Only moderators and admins can create channels');
    }

    const maxPos = await prisma.channel.aggregate({
      where: { serverId },
      _max: { position: true },
    });

    const position = (maxPos._max.position ?? -1) + 1;

    return prisma.channel.create({
      data: {
        serverId,
        categoryId: data.categoryId,
        name: data.name,
        type: data.type,
        topic: data.topic,
        position,
      },
    });
  }

  static async getServerMembers(serverId: string, userId: string) {
    await this.ensureMember(serverId, userId);
    return prisma.serverMember.findMany({
      where: { serverId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            displayName: true,
            avatar: true,
            status: true,
            customStatus: true,
            bannerColor: true,
            bio: true,
            createdAt: true,
          },
        },
      },
      orderBy: { role: 'asc' },
    });
  }

  static async joinServer(serverId: string, userId: string) {
    const existing = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId } },
    });

    if (existing) {
      return this.getServerById(serverId, userId);
    }

    await prisma.serverMember.create({
      data: {
        serverId,
        userId,
        role: 'MEMBER',
      },
    });

    return this.getServerById(serverId, userId);
  }

  static async ensureMember(serverId: string, userId: string) {
    const member = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId } },
    });
    if (!member) {
      throw new Error('Access denied: You are not a member of this server');
    }
    return member;
  }
}
