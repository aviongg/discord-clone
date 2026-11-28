import { Router, Request, Response, NextFunction } from 'express';
import { ChannelService } from './channel.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { SendMessageSchema } from '@discord-clone/shared';
import { getSocketIO } from '../../sockets';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { getParam } from '../../utils/params';
import { getChannelVoiceParticipants } from '../../sockets/voiceSocket';

const router = Router();

router.use(authenticate);

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const channelId = getParam(req, 'id');
    const channel = await ChannelService.getChannel(channelId, req.user!.id);
    res.json(channel);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.get('/:id/voice-participants', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const channelId = getParam(req, 'id');
    await ChannelService.getChannel(channelId, req.user!.id);
    const participants = getChannelVoiceParticipants(channelId);
    res.json(participants);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.get('/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const channelId = getParam(req, 'id');
    const limit = parseInt(req.query.limit as string, 10) || 50;
    const before = req.query.before as string | undefined;
    const messages = await ChannelService.getChannelMessages(channelId, req.user!.id, limit, before);
    res.json(messages.reverse());
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/:id/messages', validate(SendMessageSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const channelId = getParam(req, 'id');
    const message = await ChannelService.createChannelMessage(channelId, req.user!.id, req.body);
    
    try {
      const io = getSocketIO();
      io.to(`channel:${channelId}`).emit(SOCKET_EVENTS.MESSAGE_NEW, message);
      const ch = await ChannelService.getChannel(channelId, req.user!.id);
      io.to(`server:${ch.serverId}`).emit(SOCKET_EVENTS.UNREAD_UPDATE, {
        channelId,
        serverId: ch.serverId,
        messageId: message.id,
        senderId: req.user!.id,
      });
    } catch (_) {}

    res.status(201).json(message);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const channelRouter = router;
