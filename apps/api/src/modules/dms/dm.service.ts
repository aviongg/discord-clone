import { prisma } from '../../database/prisma';
import { SendMessageInput } from '@discord-clone/shared';

const USER_PUBLIC_SELECT = {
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
};

export class DMService {
  static async getUserDMs(userId: string) {
    const participants = await prisma.directParticipant.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            participants: {
              include: {
                user: { select: USER_PUBLIC_SELECT },
              },
            },
            messages: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              include: {
                sender: { select: { id: true, username: true, displayName: true } },
              },
            },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
    });

    return participants.map(p => ({
      ...p.conversation,
      lastMessage: p.conversation.messages[0] || null,
      otherParticipant: p.conversation.isGroup
        ? null
        : p.conversation.participants.find(part => part.userId !== userId)?.user || null,
    }));
  }

  static async getDMById(conversationId: string, userId: string) {
    const membership = await prisma.directParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId, userId },
      },
    });
    if (!membership) {
      throw new Error('Direct conversation not found or access denied');
    }

    const conv = await prisma.directConversation.findUnique({
      where: { id: conversationId },
      include: {
        participants: {
          include: {
            user: { select: USER_PUBLIC_SELECT },
          },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: {
            sender: { select: { id: true, username: true, displayName: true } },
          },
        },
      },
    });

    if (!conv) {
      throw new Error('Direct conversation not found');
    }

    return {
      ...conv,
      lastMessage: conv.messages[0] || null,
      otherParticipant: conv.isGroup
        ? null
        : conv.participants.find(part => part.userId !== userId)?.user || null,
    };
  }

  static async getOrCreateDM(
    userId: string,
    input: string | { recipientId?: string; participantIds?: string[]; name?: string }
  ) {
    const params = typeof input === 'string' ? { recipientId: input } : input;

    // Group DM creation flow
    if (params.participantIds && params.participantIds.length >= 2) {
      const uniqueIds = Array.from(new Set([userId, ...params.participantIds]));
      if (uniqueIds.length < 3) {
        throw new Error('Group conversations require at least 3 distinct participants');
      }

      const users = await prisma.user.findMany({
        where: { id: { in: uniqueIds } },
        select: { id: true, displayName: true },
      });
      if (users.length !== uniqueIds.length) {
        throw new Error('One or more selected participants do not exist');
      }

      const defaultGroupName =
        params.name?.trim() ||
        users
          .filter(u => u.id !== userId)
          .slice(0, 3)
          .map(u => u.displayName.split(' ')[0])
          .join(', ');

      const created = await prisma.directConversation.create({
        data: {
          isGroup: true,
          name: defaultGroupName,
          participants: {
            create: uniqueIds.map(id => ({ userId: id })),
          },
        },
        include: {
          participants: {
            include: {
              user: { select: USER_PUBLIC_SELECT },
            },
          },
        },
      });

      return {
        ...created,
        lastMessage: null,
        otherParticipant: null,
      };
    }

    const recipientId = params.recipientId;
    if (!recipientId) {
      throw new Error('recipientId is required');
    }

    if (userId === recipientId) {
      throw new Error('Cannot create direct conversation with yourself');
    }

    // Check if 1-on-1 conversation already exists between these 2 users
    const existing = await prisma.directConversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: recipientId } } },
        ],
      },
      include: {
        participants: {
          include: {
            user: { select: USER_PUBLIC_SELECT },
          },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: {
            sender: { select: { id: true, username: true, displayName: true } },
          },
        },
      },
    });

    if (existing) {
      return {
        ...existing,
        lastMessage: existing.messages[0] || null,
        otherParticipant:
          existing.participants.find(part => part.userId !== userId)?.user || null,
      };
    }

    const created = await prisma.directConversation.create({
      data: {
        isGroup: false,
        participants: {
          create: [{ userId }, { userId: recipientId }],
        },
      },
      include: {
        participants: {
          include: {
            user: { select: USER_PUBLIC_SELECT },
          },
        },
      },
    });

    return {
      ...created,
      lastMessage: null,
      otherParticipant:
        created.participants.find(part => part.userId !== userId)?.user || null,
    };
  }

  static async getDMMessages(conversationId: string, userId: string, limit = 50, before?: string) {
    const isParticipant = await prisma.directParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId, userId },
      },
    });

    if (!isParticipant) {
      throw new Error('Access denied to direct messages');
    }

    return prisma.message.findMany({
      where: {
        directConversationId: conversationId,
        ...(before ? { createdAt: { lt: new Date(before) } } : {}),
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        sender: {
          select: USER_PUBLIC_SELECT,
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

  static async sendDMMessage(conversationId: string, userId: string, data: SendMessageInput) {
    const isParticipant = await prisma.directParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId, userId },
      },
    });

    if (!isParticipant) {
      throw new Error('Access denied to direct messages');
    }

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          directConversationId: conversationId,
          senderId: userId,
          content: data.content,
          replyToId: data.replyToId,
        },
        include: {
          sender: {
            select: USER_PUBLIC_SELECT,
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
      }),
      prisma.directConversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      }),
    ]);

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
