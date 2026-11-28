import { Router, Request, Response } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/auth';
import { AttachmentService } from './attachment.service';
import { getParam } from '../../utils/params';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.use(authenticate);

// 1. Upload Attachment
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided in form field "file"' });
      return;
    }

    const attachment = await AttachmentService.saveAttachment(req.file, req.user!.id);
    res.status(201).json(attachment);
  } catch (err: any) {
    const status = err.statusCode || 400;
    res.status(status).json({ error: err.message });
  }
});

// 2. Download / Serve Attachment
router.get('/:id/download', async (req: Request, res: Response) => {
  try {
    const attachmentId = getParam(req, 'id');
    const { attachment, filePath } = await AttachmentService.getAttachmentFile(attachmentId, req.user!.id);

    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${attachment.mimeType.startsWith('image/') || attachment.mimeType === 'application/pdf' ? 'inline' : 'attachment'}; filename="${encodeURIComponent(attachment.originalName)}"`
    );

    res.sendFile(filePath);
  } catch (err: any) {
    const status = err.statusCode || (err.message.includes('denied') ? 403 : 404);
    res.status(status).json({ error: err.message });
  }
});

export const attachmentRouter = router;
