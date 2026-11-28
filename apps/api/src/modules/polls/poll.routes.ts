import { Router, Request, Response, NextFunction } from 'express';
import { PollService } from './poll.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { CreatePollSchema, VotePollSchema } from '@discord-clone/shared';
import { getSocketIO } from '../../sockets';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { getParam } from '../../utils/params';

const router = Router();

router.use(authenticate);

router.post('/channel/:channelId', validate(CreatePollSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const channelId = getParam(req, 'channelId');
    const poll = await PollService.createPoll(channelId, req.user!.id, req.body);
    try {
      const io = getSocketIO();
      io.to(`channel:${channelId}`).emit(SOCKET_EVENTS.POLL_UPDATE, poll);
    } catch (_) {}
    res.status(201).json(poll);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pollId = getParam(req, 'id');
    const poll = await PollService.getPollById(pollId, req.user!.id);
    res.json(poll);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

router.post('/:id/vote', validate(VotePollSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pollId = getParam(req, 'id');
    const poll = await PollService.votePoll(pollId, req.user!.id, req.body.optionId);
    try {
      const io = getSocketIO();
      io.to(`channel:${poll.channelId}`).emit(SOCKET_EVENTS.POLL_UPDATE, poll);
    } catch (_) {}
    res.json(poll);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const pollRouter = router;
