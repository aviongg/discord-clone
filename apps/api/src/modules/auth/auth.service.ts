import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../../database/prisma';
import { RegisterInput, LoginInput, UpdateProfileInput } from '@discord-clone/shared';

const SESSION_DURATION_DAYS = 30;

export class AuthService {
  static async register(data: RegisterInput) {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email.toLowerCase() }, { username: data.username.toLowerCase() }],
      },
    });

    if (existing) {
      if (existing.email.toLowerCase() === data.email.toLowerCase()) {
        throw new Error('Email is already registered');
      }
      throw new Error('Username is already taken');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        username: data.username.toLowerCase(),
        email: data.email.toLowerCase(),
        displayName: data.displayName || data.username,
        passwordHash,
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${data.username}`,
      },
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
    });

    const token = await this.createSession(user.id);
    return { user, token };
  }

  static async login(data: LoginInput) {
    const identifier = data.emailOrUsername.toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    const token = await this.createSession(user.id);
    const safeUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatar: user.avatar,
      status: user.status,
      customStatus: user.customStatus,
      bannerColor: user.bannerColor,
      bio: user.bio,
      createdAt: user.createdAt,
    };

    return { user: safeUser, token };
  }

  static async createSession(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + SESSION_DURATION_DAYS);

    await prisma.session.create({
      data: {
        userId,
        token,
        expiresAt,
      },
    });

    return token;
  }

  static async logout(token: string) {
    await prisma.session.deleteMany({ where: { token } });
  }

  static async updateProfile(userId: string, data: UpdateProfileInput) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data,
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
    });
    return updated;
  }
}
