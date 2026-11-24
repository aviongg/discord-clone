import { Router, Request, Response, NextFunction } from 'express';
import { ServerService } from './server.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { CreateServerSchema, CreateChannelSchema } from '@discord-clone/shared';
import { getParam } from '../../utils/params';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const servers = await ServerService.getUserServers(req.user!.id);
    res.json(servers);
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(CreateServerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const server = await ServerService.createServer(req.user!.id, req.body);
    res.status(201).json(server);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'id');
    const server = await ServerService.getServerById(serverId, req.user!.id);
    res.json(server);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.get('/:id/channels', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'id');
    const channels = await ServerService.getServerChannels(serverId, req.user!.id);
    res.json(channels);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/:id/channels', validate(CreateChannelSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'id');
    const channel = await ServerService.createChannel(serverId, req.user!.id, req.body);
    res.status(201).json(channel);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/:id/members', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'id');
    const members = await ServerService.getServerMembers(serverId, req.user!.id);
    res.json(members);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/:id/join', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'id');
    const server = await ServerService.joinServer(serverId, req.user!.id);
    res.json(server);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export const serverRouter = router;
