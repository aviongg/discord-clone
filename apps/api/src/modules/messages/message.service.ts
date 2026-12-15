import { prisma } from '../../database/prisma';
import { EditMessageInput, AddReactionSchema } from '@discord-clone/shared';

export class MessageService {
  static async editMessage(messageId: string, userId: string, data: EditMessageInput) {
    const message = await prisma.message.findUnique({ where: { id: messageId } });
    if (!message) {
      throw new Error('Message not found');
    }
    if (message.senderId !== userId) {
      throw new Error('Only the author can edit this message');
    }

    // Invalidate translation cache for edited message
    await prisma.messageTranslationCache.deleteMany({
      where: { messageId },
    }).catch(() => {});

    return prisma.message.update({
      where: { id: messageId },
      data: {
        content: data.content,
        originalContent: message.originalContent || message.content,
        isEdited: true,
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
        reactions: {
          include: { user: { select: { id: true, username: true, displayName: true } } },
        },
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
  }

  static async deleteMessage(messageId: string, userId: string) {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: {
        channel: {
          include: {
            server: {
              include: {
                members: { where: { userId } },
              },
            },
          },
        },
      },
    });

    if (!message) {
      throw new Error('Message not found');
    }

    const isAuthor = message.senderId === userId;
    const isModOrAdmin = message.channel?.server?.members?.[0]?.role &&
      ['OWNER', 'ADMIN', 'MODERATOR'].includes(message.channel.server.members[0].role);

    if (!isAuthor && !isModOrAdmin) {
      throw new Error('Not authorized to delete this message');
    }

    await prisma.message.delete({ where: { id: messageId } });
    return { success: true, messageId, channelId: message.channelId, directConversationId: message.directConversationId };
  }

  static async toggleReaction(messageId: string, userId: string, emoji: string) {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: {
        channel: {
          include: {
            server: {
              include: { members: { where: { userId } } },
            },
          },
        },
        directConversation: {
          include: {
            participants: { where: { userId } },
          },
        },
      },
    });

    if (!message) {
      const err = new Error('Message not found');
      (err as any).statusCode = 404;
      throw err;
    }

    if (message.channelId && (!message.channel || message.channel.server.members.length === 0)) {
      const err = new Error('Access denied: not a member of this server');
      (err as any).statusCode = 403;
      throw err;
    }

    if (
      message.directConversationId &&
      (!message.directConversation || message.directConversation.participants.length === 0)
    ) {
      const err = new Error('Access denied: not a participant in this conversation');
      (err as any).statusCode = 403;
      throw err;
    }

    const existing = await prisma.messageReaction.findUnique({
      where: {
        messageId_userId_emoji: {
          messageId,
          userId,
          emoji,
        },
      },
    });

    if (existing) {
      await prisma.messageReaction.delete({ where: { id: existing.id } });
    } else {
      await prisma.messageReaction.create({
        data: { messageId, userId, emoji },
      });
    }

    const reactions = await prisma.messageReaction.findMany({
      where: { messageId },
      include: {
        user: { select: { id: true, username: true, displayName: true } },
      },
    });

    return {
      reactions,
      channelId: message.channelId,
      directConversationId: message.directConversationId,
    };
  }
}
