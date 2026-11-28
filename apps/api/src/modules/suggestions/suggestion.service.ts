import crypto from 'crypto';
import { prisma } from '../../database/prisma';
import { CreateSuggestionInput } from '@discord-clone/shared';
import { config } from '../../config';

export class SuggestionService {
  private static generateHash(serverId: string, userId: string): string {
    return crypto
      .createHmac('sha256', config.sessionSecret)
      .update(`${serverId}:${userId}:suggestion`)
      .digest('hex');
  }

  static async getServerSuggestions(serverId: string, userId: string, status?: string) {
    const isMember = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId } },
    });
    if (!isMember) {
      throw new Error('Access denied');
    }

    const voterHash = this.generateHash(serverId, userId);

    const suggestions = await prisma.suggestion.findMany({
      where: {
        serverId,
        ...(status ? { status } : {}),
      },
      include: {
        votes: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return suggestions.map(s => ({
      id: s.id,
      serverId: s.serverId,
      title: s.title,
      description: s.description,
      status: s.status,
      upvotesCount: s.votes.length,
      userHasUpvoted: s.votes.some(v => v.voterHash === voterHash),
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    }));
  }

  static async createSuggestion(serverId: string, userId: string, data: CreateSuggestionInput) {
    const isMember = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId } },
    });
    if (!isMember) {
      throw new Error('Access denied');
    }

    const authorHash = this.generateHash(serverId, userId);

    const suggestion = await prisma.suggestion.create({
      data: {
        serverId,
        authorHash,
        title: data.title,
        description: data.description,
        status: 'OPEN',
      },
    });

    return {
      id: suggestion.id,
      serverId: suggestion.serverId,
      title: suggestion.title,
      description: suggestion.description,
      status: suggestion.status,
      upvotesCount: 0,
      userHasUpvoted: false,
      createdAt: suggestion.createdAt.toISOString(),
      updatedAt: suggestion.updatedAt.toISOString(),
    };
  }

  static async toggleUpvote(suggestionId: string, userId: string) {
    const suggestion = await prisma.suggestion.findUnique({
      where: { id: suggestionId },
    });
    if (!suggestion) {
      throw new Error('Suggestion not found');
    }

    const voterHash = this.generateHash(suggestion.serverId, userId);

    const existing = await prisma.suggestionVote.findUnique({
      where: {
        suggestionId_voterHash: { suggestionId, voterHash },
      },
    });

    if (existing) {
      await prisma.suggestionVote.delete({ where: { id: existing.id } });
    } else {
      await prisma.suggestionVote.create({
        data: { suggestionId, voterHash },
      });
    }

    const count = await prisma.suggestionVote.count({ where: { suggestionId } });
    return { suggestionId, upvotesCount: count, userHasUpvoted: !existing };
  }

  static async updateStatus(suggestionId: string, userId: string, status: string) {
    const suggestion = await prisma.suggestion.findUnique({
      where: { id: suggestionId },
      include: {
        server: {
          include: { members: { where: { userId } } },
        },
      },
    });

    if (!suggestion || suggestion.server.members.length === 0) {
      throw new Error('Suggestion not found or access denied');
    }

    const role = suggestion.server.members[0].role;
    if (!['OWNER', 'ADMIN', 'MODERATOR'].includes(role)) {
      throw new Error('Only moderators and admins can update suggestion status');
    }

    return prisma.suggestion.update({
      where: { id: suggestionId },
      data: { status },
    });
  }
}
