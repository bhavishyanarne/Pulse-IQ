import { Router } from 'express';
import type { Request, Response } from 'express';
import { countReadings } from '../../database/readingsRepository.ts';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  try {
    const totalReadings = countReadings();
    res.json({
      status: 'ok',
      app: 'pulse-iq',
      database: 'sqlite-connected',
      totalReadings,
    });
  } catch (error) {
    console.error('Healthcheck error:', error);
    res.status(500).json({ status: 'error', database: 'unavailable' });
  }
});

export default router;
