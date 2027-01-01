import { Router, Request, Response } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth';
import { translateTextEnToSiTa } from '../../utils/translate';

const router = Router();

router.use(requireAuth);
router.use(requireRole(['ADMIN', 'STAFF']));

router.post('/', async (req: Request, res: Response) => {
  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!rawText) {
    res.json({ data: { si: '', ta: '' } });
    return;
  }

  const result = await translateTextEnToSiTa(rawText);
  res.json({ data: result });
});

export default router;
