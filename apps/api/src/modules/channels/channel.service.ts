import { prisma } from '../../database/prisma';
import { SendMessageInput } from '@discord-clone/shared';

export class ChannelService {
  static async getChannel(channelId: string, userId: string) {
    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      include: {
        server: {
          include: {
            members: { where: { userId } },
          },
        },
      },
    });

    if (!channel || channel.server.members.length === 0) {
      throw new Error('Channel not found or access denied');
    }

    return channel;
  }

  static async getChannelMessages(channelId: string, userId: string, limit = 50, before?: string) {
    await this.getChannel(channelId, userId);

    return prisma.message.findMany({
      where: {
        channelId,
        ...(before ? { createdAt: { lt: new Date(before) } } : {}),
      },
      take: limit,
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
        reactions: {
          include: {
            user: { select: { id: true, username: true, displayName: true } },
          },
        },
        poll: {
          include: {
            options: true,
            creator: { select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true } },
            votes: true,
          },
        },
        replyTo: {
          select: {
            id: true,
            content: true,
            sender: { select: { id: true, username: true, displayName: true } },
          },
        },
        attachments: true,
        translations: true,
      },
    });
  }

  static async createChannelMessage(channelId: string, userId: string, data: SendMessageInput) {
    await this.getChannel(channelId, userId);

    const message = await prisma.message.create({
      data: {
        channelId,
        senderId: userId,
        content: data.content,
        replyToId: data.replyToId,
      },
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
        reactions: true,
        attachments: true,
        replyTo: {
          select: {
            id: true,
            content: true,
            sender: { select: { id: true, username: true, displayName: true } },
          },
        },
      },
    });

    if (data.attachmentIds && data.attachmentIds.length > 0) {
      await prisma.attachment.updateMany({
        where: { id: { in: data.attachmentIds }, uploaderId: userId },
        data: { messageId: message.id },
      });
      const attachments = await prisma.attachment.findMany({
        where: { messageId: message.id },
      });
      (message as any).attachments = attachments.map(a => ({
        ...a,
        url: `/api/attachments/${a.id}/download`,
        createdAt: a.createdAt.toISOString(),
      }));
    }

    return message;
  }
}
