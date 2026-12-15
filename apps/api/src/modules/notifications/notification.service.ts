import { prisma } from '../../database/prisma';

export class NotificationService {
  static async getUnreadStates(userId: string) {
    // 1. Get user servers and their channels
    const serverMemberships = await prisma.serverMember.findMany({
      where: { userId },
      include: {
        server: {
          include: {
            channels: {
              where: { type: 'TEXT' },
              select: { id: true, serverId: true },
            },
          },
        },
      },
    });

    // 2. Get user direct conversations
    const dmMemberships = await prisma.directParticipant.findMany({
      where: { userId },
      select: { conversationId: true },
    });

    // 3. Get existing read states
    const readStates = await prisma.channelReadState.findMany({
      where: { userId },
    });

    const channelReadMap = new Map<string, Date>();
    const dmReadMap = new Map<string, Date>();

    for (const rs of readStates) {
      if (rs.channelId) {
        channelReadMap.set(rs.channelId, rs.lastReadAt);
      }
      if (rs.directConversationId) {
        dmReadMap.set(rs.directConversationId, rs.lastReadAt);
      }
    }

    const channelUnreads: Record<string, number> = {};
    const serverUnreads: Record<string, number> = {};
    const dmUnreads: Record<string, number> = {};
    const channelLastReadAt: Record<string, string> = {};
    const dmLastReadAt: Record<string, string> = {};

    // 4. Calculate unread counts for channels
    for (const sm of serverMemberships) {
      if (!sm.server) continue;
      let serverTotal = 0;
      for (const ch of sm.server.channels) {
        const lastRead = channelReadMap.get(ch.id);
        if (lastRead) {
          channelLastReadAt[ch.id] = lastRead.toISOString();
        }
        const count = await prisma.message.count({
          where: {
            channelId: ch.id,
            ...(lastRead ? { createdAt: { gt: lastRead } } : {}),
          },
        });

        if (count > 0) {
          channelUnreads[ch.id] = count;
          serverTotal += count;
        }
      }

      if (serverTotal > 0) {
        serverUnreads[sm.serverId] = serverTotal;
      }
    }

    // 5. Calculate unread counts for DMs
    for (const dm of dmMemberships) {
      const lastRead = dmReadMap.get(dm.conversationId);
      if (lastRead) {
        dmLastReadAt[dm.conversationId] = lastRead.toISOString();
      }
      const count = await prisma.message.count({
        where: {
          directConversationId: dm.conversationId,
          senderId: { not: userId },
          ...(lastRead ? { createdAt: { gt: lastRead } } : {}),
        },
      });

      if (count > 0) {
        dmUnreads[dm.conversationId] = count;
      }
    }

    return {
      channelUnreads,
      serverUnreads,
      dmUnreads,
      channelLastReadAt,
      dmLastReadAt,
    };
  }

  static async markChannelRead(userId: string, channelId: string) {
    return prisma.channelReadState.upsert({
      where: {
        userId_channelId: {
          userId,
          channelId,
        },
      },
      create: {
        userId,
        channelId,
        lastReadAt: new Date(),
      },
      update: {
        lastReadAt: new Date(),
      },
    });
  }

  static async markDMRead(userId: string, directConversationId: string) {
    return prisma.channelReadState.upsert({
      where: {
        userId_directConversationId: {
          userId,
          directConversationId,
        },
      },
      create: {
        userId,
        directConversationId,
        lastReadAt: new Date(),
      },
      update: {
        lastReadAt: new Date(),
      },
    });
  }
}
