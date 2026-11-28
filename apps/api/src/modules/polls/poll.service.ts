import crypto from 'crypto';
import { prisma } from '../../database/prisma';
import { CreatePollInput, VotePollSchema } from '@discord-clone/shared';
import { config } from '../../config';

export class PollService {
  private static generateVoterHash(pollId: string, userId: string): string {
    return crypto
      .createHmac('sha256', config.sessionSecret)
      .update(`${pollId}:${userId}`)
      .digest('hex');
  }

  static async createPoll(channelId: string, userId: string, data: CreatePollInput) {
    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      include: {
        server: {
          include: { members: { where: { userId } } },
        },
      },
    });

    if (!channel || channel.server.members.length === 0) {
      throw new Error('Channel not found or access denied');
    }

    const expiresAt = data.durationHours
      ? new Date(Date.now() + data.durationHours * 60 * 60 * 1000)
      : null;

    // Create poll and an attached message in channel
    return prisma.$transaction(async tx => {
      const message = await tx.message.create({
        data: {
          channelId,
          senderId: userId,
          content: `📊 Poll: ${data.question}`,
        },
      });

      const poll = await tx.poll.create({
        data: {
          channelId,
          messageId: message.id,
          creatorId: userId,
          question: data.question,
          expiresAt,
          options: {
            create: data.options.map(text => ({ text })),
          },
        },
        include: {
          options: true,
          creator: {
            select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true },
          },
        },
      });

      return this.formatPollResponse(poll, userId);
    });
  }

  static async votePoll(pollId: string, userId: string, optionId: string) {
    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        options: true,
        channel: {
          include: {
            server: {
              include: { members: { where: { userId } } },
            },
          },
        },
      },
    });

    if (!poll || poll.channel.server.members.length === 0) {
      throw new Error('Poll not found or access denied');
    }

    if (poll.isClosed || (poll.expiresAt && poll.expiresAt < new Date())) {
      throw new Error('This poll is closed for voting');
    }

    const validOption = poll.options.some(opt => opt.id === optionId);
    if (!validOption) {
      throw new Error('Invalid poll option');
    }

    const voterHash = this.generateVoterHash(pollId, userId);

    // Atomically upsert or ensure single vote
    const existingVote = await prisma.pollVote.findUnique({
      where: {
        pollId_voterHash: { pollId, voterHash },
      },
    });

    if (existingVote) {
      if (existingVote.optionId === optionId) {
        // Toggle off / remove vote
        await prisma.pollVote.delete({ where: { id: existingVote.id } });
      } else {
        // Change vote
        await prisma.pollVote.update({
          where: { id: existingVote.id },
          data: { optionId },
        });
      }
    } else {
      // Cast new vote
      await prisma.pollVote.create({
        data: {
          pollId,
          optionId,
          voterHash,
        },
      });
    }

    return this.getPollById(pollId, userId);
  }

  static async getPollById(pollId: string, userId: string) {
    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        options: {
          include: {
            _count: { select: { votes: true } },
          },
        },
        creator: {
          select: { id: true, username: true, displayName: true, avatar: true, status: true, email: true, createdAt: true },
        },
      },
    });

    if (!poll) {
      throw new Error('Poll not found');
    }

    const voterHash = this.generateVoterHash(pollId, userId);
    const userVote = await prisma.pollVote.findUnique({
      where: {
        pollId_voterHash: { pollId, voterHash },
      },
    });

    const totalVotes = poll.options.reduce((sum, opt) => sum + opt._count.votes, 0);

    const formattedOptions = poll.options.map(opt => ({
      id: opt.id,
      pollId: opt.pollId,
      text: opt.text,
      voteCount: opt._count.votes,
      percentage: totalVotes > 0 ? Math.round((opt._count.votes / totalVotes) * 100) : 0,
    }));

    return {
      id: poll.id,
      channelId: poll.channelId,
      messageId: poll.messageId,
      creatorId: poll.creatorId,
      creator: poll.creator,
      question: poll.question,
      options: formattedOptions,
      isClosed: poll.isClosed || (poll.expiresAt ? poll.expiresAt < new Date() : false),
      expiresAt: poll.expiresAt ? poll.expiresAt.toISOString() : null,
      totalVotes,
      userVotedOptionId: userVote?.optionId || null,
      createdAt: poll.createdAt.toISOString(),
    };
  }

  private static formatPollResponse(poll: any, userId: string) {
    const formattedOptions = poll.options.map((opt: any) => ({
      id: opt.id,
      pollId: opt.pollId,
      text: opt.text,
      voteCount: 0,
      percentage: 0,
    }));

    return {
      id: poll.id,
      channelId: poll.channelId,
      messageId: poll.messageId,
      creatorId: poll.creatorId,
      creator: poll.creator,
      question: poll.question,
      options: formattedOptions,
      isClosed: false,
      expiresAt: poll.expiresAt ? poll.expiresAt.toISOString() : null,
      totalVotes: 0,
      userVotedOptionId: null,
      createdAt: poll.createdAt.toISOString(),
    };
  }
}
