import { prisma } from '../../database/prisma';

export interface SearchOptions {
  serverId?: string;
  channelId?: string;
  limit?: number;
  page?: number;
}

export class SearchService {
  static async searchMessages(userId: string, query: string, options: SearchOptions = {}) {
    const trimmed = (query || '').trim();
    if (!trimmed) {
      return { results: [], total: 0, page: 1, hasMore: false };
    }

    const limit = Math.min(Math.max(Number(options.limit) || 20, 1), 50);
    const page = Math.max(Number(options.page) || 1, 1);
    const skip = (page - 1) * limit;

    // 1. Identify all servers where user is an active member
    const userMemberships = await prisma.serverMember.findMany({
      where: { userId },
      select: { serverId: true },
    });
    const authorizedServerIds = userMemberships.map(m => m.serverId);

    // 2. Identify all direct conversations where user is participant
    const userDmParticipants = await prisma.directParticipant.findMany({
      where: { userId },
      select: { conversationId: true },
    });
    const authorizedDmIds = userDmParticipants.map(p => p.conversationId);

    // 3. Build where condition with strict object-level security
    let channelFilter: any = {
      channel: {
        serverId: { in: authorizedServerIds },
      },
    };

    if (options.serverId) {
      if (!authorizedServerIds.includes(options.serverId)) {
        const err = new Error('Access denied: You are not a member of this server');
        (err as any).statusCode = 403;
        throw err;
      }
      channelFilter = {
        channel: {
          serverId: options.serverId,
        },
      };
    }

    if (options.channelId) {
      const targetChannel = await prisma.channel.findUnique({
        where: { id: options.channelId },
        select: { serverId: true },
      });
      if (!targetChannel || !authorizedServerIds.includes(targetChannel.serverId)) {
        const err = new Error('Access denied to this channel');
        (err as any).statusCode = 403;
        throw err;
      }
      channelFilter = { channelId: options.channelId };
    }

    const whereClause: any = {
      content: {
        contains: trimmed,
        mode: 'insensitive',
      },
      OR: [
        channelFilter,
        ...(options.serverId || options.channelId
          ? []
          : [{ directConversationId: { in: authorizedDmIds } }]),
      ],
    };

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: whereClause }),
      prisma.message.findMany({
        where: whereClause,
        take: limit,
        skip,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: {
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
          channel: {
            select: {
              id: true,
              name: true,
              serverId: true,
              server: {
                select: { id: true, name: true },
              },
            },
          },
          directConversation: {
            select: { id: true },
          },
          attachments: true,
        },
      }),
    ]);

    const results = messages.map(m => ({
      id: m.id,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
      channelId: m.channelId,
      channelName: m.channel?.name || null,
      serverId: m.channel?.serverId || null,
      serverName: m.channel?.server?.name || null,
      directConversationId: m.directConversationId,
      sender: m.sender,
      attachments: m.attachments.map(a => ({
        id: a.id,
        originalName: a.originalName,
        storageName: a.storageName,
        mimeType: a.mimeType,
        sizeBytes: a.sizeBytes,
        url: `/api/attachments/${a.id}/download`,
        createdAt: a.createdAt.toISOString(),
      })),
    }));

    return {
      results,
      total,
      page,
      hasMore: skip + messages.length < total,
    };
  }
}
