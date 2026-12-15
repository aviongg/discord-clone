import { Router, Request, Response, NextFunction } from 'express';
import { MessageService } from './message.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { EditMessageSchema, AddReactionSchema } from '@discord-clone/shared';
import { getSocketIO } from '../../sockets';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { getParam } from '../../utils/params';

const router = Router();

router.use(authenticate);

router.patch('/:id', validate(EditMessageSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const messageId = getParam(req, 'id');
    const updated = await MessageService.editMessage(messageId, req.user!.id, req.body);
    try {
      const io = getSocketIO();
      const room = updated.channelId ? `channel:${updated.channelId}` : `dm:${updated.directConversationId}`;
      io.to(room).emit(SOCKET_EVENTS.MESSAGE_UPDATE, updated);
    } catch (_) {}
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const messageId = getParam(req, 'id');
    const result = await MessageService.deleteMessage(messageId, req.user!.id);
    try {
      const io = getSocketIO();
      const room = result.channelId ? `channel:${result.channelId}` : `dm:${result.directConversationId}`;
      io.to(room).emit(SOCKET_EVENTS.MESSAGE_DELETE, { messageId });
    } catch (_) {}
    res.json(result);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/:id/reactions', validate(AddReactionSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const messageId = getParam(req, 'id');
    const result = await MessageService.toggleReaction(messageId, req.user!.id, req.body.emoji);
    try {
      const io = getSocketIO();
      const room = result.channelId ? `channel:${result.channelId}` : `dm:${result.directConversationId}`;
      io.to(room).emit(SOCKET_EVENTS.REACTION_UPDATE, { messageId, reactions: result.reactions });
    } catch (_) {}
    res.json({ messageId, reactions: result.reactions });
  } catch (err: any) {
    const status = err.statusCode || 400;
    res.status(status).json({ error: err.message });
  }
});

export const messageRouter = router;
