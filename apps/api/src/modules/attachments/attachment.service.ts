import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { prisma } from '../../database/prisma';

// Resolve uploads directory safely regardless of whether running from workspace root or apps/api
const UPLOADS_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : (process.cwd().endsWith('apps\\api') || process.cwd().endsWith('apps/api'))
  ? path.resolve(process.cwd(), 'uploads')
  : path.resolve(process.cwd(), 'apps/api/uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
]);

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export class AttachmentService {
  static getUploadsDir(): string {
    return UPLOADS_DIR;
  }

  static async saveAttachment(file: Express.Multer.File, uploaderId: string) {
    if (!file) {
      throw new Error('No file provided');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new Error(`File type ${file.mimetype} is not supported. Allowed: images (jpeg, png, webp, gif), PDF, TXT`);
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds 10MB limit`);
    }

    const ext = path.extname(file.originalname) || '';
    const safeExt = ext.replace(/[^a-zA-Z0-9.]/g, '').slice(0, 10);
    const storageName = `${crypto.randomUUID()}${safeExt}`;
    const filePath = path.resolve(UPLOADS_DIR, storageName);

    fs.writeFileSync(filePath, file.buffer);

    const attachment = await prisma.attachment.create({
      data: {
        uploaderId,
        originalName: path.basename(file.originalname),
        storageName,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      },
    });

    return {
      id: attachment.id,
      originalName: attachment.originalName,
      storageName: attachment.storageName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      url: `/api/attachments/${attachment.id}/download`,
      createdAt: attachment.createdAt.toISOString(),
    };
  }

  static async getAttachmentFile(attachmentId: string, userId: string) {
    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: {
        message: {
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
            directConversation: {
              include: {
                participants: { where: { userId } },
              },
            },
          },
        },
      },
    });

    if (!attachment) {
      const err = new Error('Attachment not found');
      (err as any).statusCode = 404;
      throw err;
    }

    // Access authorization check
    if (attachment.message) {
      const msg = attachment.message;
      if (msg.channel) {
        if (!msg.channel.server?.members || msg.channel.server.members.length === 0) {
          const err = new Error('Access denied: You are not a member of this server');
          (err as any).statusCode = 403;
          throw err;
        }
      } else if (msg.directConversation) {
        if (!msg.directConversation.participants || msg.directConversation.participants.length === 0) {
          const err = new Error('Access denied: You are not a participant in this conversation');
          (err as any).statusCode = 403;
          throw err;
        }
      }
    } else {
      // Unlinked attachment only accessible by the uploader
      if (attachment.uploaderId !== userId) {
        const err = new Error('Access denied to unlinked attachment');
        (err as any).statusCode = 403;
        throw err;
      }
    }

    const filePath = path.resolve(UPLOADS_DIR, attachment.storageName);

    // Prevent directory traversal
    if (!filePath.startsWith(UPLOADS_DIR)) {
      const err = new Error('Invalid file path');
      (err as any).statusCode = 400;
      throw err;
    }

    if (!fs.existsSync(filePath)) {
      const err = new Error('File not found on disk');
      (err as any).statusCode = 404;
      throw err;
    }

    return { attachment, filePath };
  }
}
