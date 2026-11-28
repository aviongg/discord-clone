import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { SearchService } from './search.service';

const router = Router();
router.use(authenticate);

// 1. Search Messages Across Authorized Channels & DMs
router.get('/messages', async (req: Request, res: Response) => {
  try {
    const q = (req.query.q as string) || '';
    const serverId = req.query.serverId as string | undefined;
    const channelId = req.query.channelId as string | undefined;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const page = parseInt(req.query.page as string, 10) || 1;

    const data = await SearchService.searchMessages(req.user!.id, q, {
      serverId,
      channelId,
      limit,
      page,
    });

    res.json(data);
  } catch (err: any) {
    const status = err.statusCode || (err.message.includes('denied') ? 403 : 500);
    res.status(status).json({ error: err.message });
  }
});

export const searchRouter = router;
