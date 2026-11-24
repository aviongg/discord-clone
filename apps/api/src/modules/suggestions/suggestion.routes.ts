import { Router, Request, Response, NextFunction } from 'express';
import { SuggestionService } from './suggestion.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { CreateSuggestionSchema, UpdateSuggestionStatusSchema } from '@discord-clone/shared';
import { getSocketIO } from '../../sockets';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { getParam } from '../../utils/params';

const router = Router();

router.use(authenticate);

router.get('/server/:serverId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'serverId');
    const status = req.query.status as string | undefined;
    const suggestions = await SuggestionService.getServerSuggestions(serverId, req.user!.id, status);
    res.json(suggestions);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/server/:serverId', validate(CreateSuggestionSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'serverId');
    const suggestion = await SuggestionService.createSuggestion(serverId, req.user!.id, req.body);
    try {
      const io = getSocketIO();
      io.to(`server:${serverId}`).emit(SOCKET_EVENTS.SUGGESTION_UPDATE, suggestion);
    } catch (_) {}
    res.status(201).json(suggestion);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/upvote', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const suggestionId = getParam(req, 'id');
    const result = await SuggestionService.toggleUpvote(suggestionId, req.user!.id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:id/status', validate(UpdateSuggestionStatusSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const suggestionId = getParam(req, 'id');
    const updated = await SuggestionService.updateStatus(suggestionId, req.user!.id, req.body.status);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const suggestionRouter = router;
