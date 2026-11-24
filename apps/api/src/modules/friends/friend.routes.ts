import { Router, Request, Response, NextFunction } from 'express';
import { FriendService } from './friend.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { SendFriendRequestSchema } from '@discord-clone/shared';
import { getParam } from '../../utils/params';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await FriendService.getFriends(req.user!.id);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/requests', validate(SendFriendRequestSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await FriendService.sendFriendRequest(req.user!.id, req.body.username);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/requests/:id/accept', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestId = getParam(req, 'id');
    const result = await FriendService.acceptRequest(requestId, req.user!.id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/requests/:id/decline', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestId = getParam(req, 'id');
    const result = await FriendService.declineRequest(requestId, req.user!.id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const friendRouter = router;
