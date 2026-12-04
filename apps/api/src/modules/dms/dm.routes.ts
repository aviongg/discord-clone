import { Router, Request, Response, NextFunction } from 'express';
import { DMService } from './dm.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { CreateDMSchema, SendMessageSchema } from '@discord-clone/shared';
import { getSocketIO } from '../../sockets';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { getParam } from '../../utils/params';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversations = await DMService.getUserDMs(req.user!.id);
    res.json(conversations);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const dmId = getParam(req, 'id');
    const conversation = await DMService.getDMById(dmId, req.user!.id);
    res.json(conversation);
  } catch (err: any) {
    const status = err.message?.toLowerCase().includes('access denied') ? 403 : 404;
    res.status(status).json({ error: err.message });
  }
});

router.post('/', validate(CreateDMSchema), async (req: Request, res: Response) => {
  try {
    const conversation = await DMService.getOrCreateDM(req.user!.id, req.body);
    res.status(201).json(conversation);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/:id/messages', async (req: Request, res: Response) => {
  try {
    const dmId = getParam(req, 'id');
    const limit = parseInt(req.query.limit as string, 10) || 50;
    const before = req.query.before as string | undefined;
    const messages = await DMService.getDMMessages(dmId, req.user!.id, limit, before);
    res.json(messages.reverse());
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/:id/messages', validate(SendMessageSchema), async (req: Request, res: Response) => {
  try {
    const dmId = getParam(req, 'id');
    const message = await DMService.sendDMMessage(dmId, req.user!.id, req.body);
    try {
      const io = getSocketIO();
      io.to(`dm:${dmId}`).emit(SOCKET_EVENTS.MESSAGE_NEW, message);

      const conv = await DMService.getDMById(dmId, req.user!.id);
      for (const participant of conv.participants) {
        if (participant.userId !== req.user!.id) {
          io.to(`user:${participant.userId}`).emit(SOCKET_EVENTS.UNREAD_UPDATE, {
            directConversationId: dmId,
            messageId: message.id,
            senderId: req.user!.id,
            message,
          });
        }
      }
    } catch (_) {}
    res.status(201).json(message);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const dmRouter = router;
