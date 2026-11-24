import { Router, Request, Response, NextFunction } from 'express';
import { TranslationService } from './translation.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { TranslateMessageSchema } from '@discord-clone/shared';

const router = Router();

router.use(authenticate);

router.post('/', validate(TranslateMessageSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await TranslationService.translateMessage(req.body, req.user!.id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const translationRouter = router;
