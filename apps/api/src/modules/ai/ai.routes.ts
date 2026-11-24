import { Router, Request, Response, NextFunction } from 'express';
import { AIService } from './ai.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AISummarySchema } from '@discord-clone/shared';

const router = Router();

router.use(authenticate);

router.post('/summarize', validate(AISummarySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await AIService.summarizeChannel(req.body.channelId, req.user!.id, req.body.messageCount);
    res.json(summary);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const aiRouter = router;
