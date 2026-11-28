import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { NotificationService } from './notification.service';

const router = Router();
router.use(authenticate);

// 1. Get Unread States for User
router.get('/unreads', async (req: Request, res: Response) => {
  try {
    const unreads = await NotificationService.getUnreadStates(req.user!.id);
    res.json(unreads);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Mark Channel or DM as Read
router.post('/mark-read', async (req: Request, res: Response) => {
  try {
    const { channelId, directConversationId } = req.body;

    if (channelId) {
      await NotificationService.markChannelRead(req.user!.id, channelId);
    } else if (directConversationId) {
      await NotificationService.markDMRead(req.user!.id, directConversationId);
    } else {
      res.status(400).json({ error: 'channelId or directConversationId required' });
      return;
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export const notificationRouter = router;
