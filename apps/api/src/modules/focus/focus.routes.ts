import { Router, Request, Response, NextFunction } from 'express';
import { FocusService } from './focus.service';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { CreateFocusRoomSchema, FocusRoomActionSchema } from '@discord-clone/shared';
import { getSocketIO } from '../../sockets';
import { SOCKET_EVENTS } from '@discord-clone/shared';
import { getParam } from '../../utils/params';

const router = Router();

router.use(authenticate);

router.get('/server/:serverId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'serverId');
    const rooms = await FocusService.getServerFocusRooms(serverId, req.user!.id);
    res.json(rooms);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/server/:serverId', validate(CreateFocusRoomSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serverId = getParam(req, 'serverId');
    const room = await FocusService.createFocusRoom(serverId, req.user!.id, req.body);
    try {
      const io = getSocketIO();
      io.to(`server:${serverId}`).emit(SOCKET_EVENTS.FOCUS_STATE, room);
    } catch (_) {}
    res.status(201).json(room);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roomId = getParam(req, 'id');
    const room = await FocusService.getFocusRoom(roomId, req.user!.id);
    res.json(room);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/:id/join', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roomId = getParam(req, 'id');
    const room = await FocusService.joinFocusRoom(roomId, req.user!.id);
    try {
      const io = getSocketIO();
      io.to(`focus:${roomId}`).emit(SOCKET_EVENTS.FOCUS_STATE, room);
    } catch (_) {}
    res.json(room);
  } catch (err: any) {
    const status = err.message?.toLowerCase().includes('access denied') ? 403 : 400;
    res.status(status).json({ error: err.message });
  }
});

router.post('/:id/leave', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roomId = getParam(req, 'id');
    const room = await FocusService.leaveFocusRoom(roomId, req.user!.id);
    try {
      const io = getSocketIO();
      io.to(`focus:${roomId}`).emit(SOCKET_EVENTS.FOCUS_STATE, room);
    } catch (_) {}
    res.json(room);
  } catch (err: any) {
    const status = err.message?.toLowerCase().includes('access denied') ? 403 : 400;
    res.status(status).json({ error: err.message });
  }
});

router.post('/:id/action', validate(FocusRoomActionSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roomId = getParam(req, 'id');
    const room = await FocusService.handleAction(roomId, req.user!.id, req.body);
    try {
      const io = getSocketIO();
      io.to(`focus:${roomId}`).emit(SOCKET_EVENTS.FOCUS_STATE, room);
    } catch (_) {}
    res.json(room);
  } catch (err: any) {
    const status = err.message?.toLowerCase().includes('access denied') ? 403 : 400;
    res.status(status).json({ error: err.message });
  }
});

export const focusRouter = router;
