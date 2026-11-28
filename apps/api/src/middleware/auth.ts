import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/prisma';
import { config } from '../config';

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string | null;
  status: string;
  customStatus: string | null;
  bannerColor: string | null;
  bio: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      sessionToken?: string;
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies[config.cookieName] || req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const session = await prisma.session.findUnique({
      where: { token },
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
          },
        },
      },
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) {
        await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      }
      res.clearCookie(config.cookieName);
      res.status(401).json({ error: 'Session expired or invalid' });
      return;
    }

    req.user = session.user;
    req.sessionToken = token;
    next();
  } catch (error) {
    next(error);
  }
}
