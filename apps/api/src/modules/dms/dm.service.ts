import { prisma } from '../../database/prisma';
import { SendMessageInput } from '@discord-clone/shared';

export class DMService {
  static async getUserDMs(userId: string) {
    const participants = await prisma.directParticipant.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            participants: {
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
      otherParticipant: p.conversation.participants.find(part => part.userId !== userId)?.user || null,
    }));
  }

  static async getOrCreateDM(userId: string, recipientId: string) {
    if (userId === recipientId) {
      throw new Error('Cannot create direct conversation with yourself');
    }

    // Check if conversation already exists between these 2 users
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
      },
    });

    if (existing) {
      return existing;
    }

    return prisma.directConversation.create({
      data: {
        isGroup: false,
        participants: {
          create: [{ userId }, { userId: recipientId }],
        },
      },
      include: {
        participants: {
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
      },
    });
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
