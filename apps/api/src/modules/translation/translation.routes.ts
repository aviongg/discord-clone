import { Router, Request, Response } from 'express';
import { TranslationService } from './translation.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { TranslateMessageSchema } from '@discord-clone/shared';

const router = Router();

router.use(authenticate);

router.post('/', validate(TranslateMessageSchema), async (req: Request, res: Response) => {
  try {
    const result = await TranslationService.translateMessage(req.body, req.user!.id);
    res.json(result);
  } catch (err: any) {
    const status =
      err.statusCode ||
      (err.message?.toLowerCase().includes('access denied') ? 403 : 400);
    res.status(status).json({ error: err.message });
  }
});

export const translationRouter = router;
