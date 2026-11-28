import { prisma } from '../../database/prisma';

export class FriendService {
  static async getFriends(userId: string) {
    const [friendships, requests] = await Promise.all([
      prisma.friendship.findMany({
        where: {
          OR: [{ userId }, { friendId: userId }],
        },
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
          friend: {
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
      }),
      prisma.friendRequest.findMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
          status: 'PENDING',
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
          receiver: {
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
      }),
    ]);

    const acceptedFriends = friendships.map(f => {
      const isUser = f.userId === userId;
      return {
        id: f.id,
        status: f.status,
        friend: isUser ? f.friend : f.user,
        createdAt: f.createdAt,
      };
    });

    const pendingIncoming = requests.filter(r => r.receiverId === userId);
    const pendingOutgoing = requests.filter(r => r.senderId === userId);

    return {
      friends: acceptedFriends,
      pendingIncoming,
      pendingOutgoing,
    };
  }

  static async sendFriendRequest(senderId: string, targetUsername: string) {
    const targetUser = await prisma.user.findFirst({
      where: { username: targetUsername.toLowerCase() },
    });

    if (!targetUser) {
      throw new Error(`User "${targetUsername}" not found`);
    }

    if (targetUser.id === senderId) {
      throw new Error('You cannot add yourself as a friend');
    }

    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userId: senderId, friendId: targetUser.id },
          { userId: targetUser.id, friendId: senderId },
        ],
      },
    });

    if (existingFriendship) {
      throw new Error('You are already friends with this user');
    }

    const existingRequest = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId, receiverId: targetUser.id },
          { senderId: targetUser.id, receiverId: senderId },
        ],
        status: 'PENDING',
      },
    });

    if (existingRequest) {
      if (existingRequest.senderId === targetUser.id) {
        // Automatically accept mutual request
        await prisma.friendRequest.update({
          where: { id: existingRequest.id },
          data: { status: 'ACCEPTED' },
        });
        await prisma.friendship.create({
          data: { userId: senderId, friendId: targetUser.id, status: 'ACCEPTED' },
        });
        return { message: 'Friend request accepted automatically' };
      }
      throw new Error('Friend request already pending');
    }

    return prisma.friendRequest.create({
      data: {
        senderId,
        receiverId: targetUser.id,
        status: 'PENDING',
      },
      include: {
        receiver: {
          select: { id: true, username: true, displayName: true, avatar: true },
        },
      },
    });
  }

  static async acceptRequest(requestId: string, userId: string) {
    const request = await prisma.friendRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || request.receiverId !== userId || request.status !== 'PENDING') {
      throw new Error('Friend request not found or unauthorized');
    }

    await prisma.$transaction([
      prisma.friendRequest.update({
        where: { id: requestId },
        data: { status: 'ACCEPTED' },
      }),
      prisma.friendship.create({
        data: {
          userId: request.senderId,
          friendId: request.receiverId,
          status: 'ACCEPTED',
        },
      }),
    ]);

    return { success: true };
  }

  static async declineRequest(requestId: string, userId: string) {
    const request = await prisma.friendRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || (request.receiverId !== userId && request.senderId !== userId)) {
      throw new Error('Friend request not found or unauthorized');
    }

    await prisma.friendRequest.delete({ where: { id: requestId } });
    return { success: true };
  }
}
