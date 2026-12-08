import express from 'express';
import type { Express, Request, Response } from 'express';
import path from 'node:path';
import { ensureDatabaseSeeded } from '../database/seed.ts';
import { ENV } from './config/env.ts';
import archiveRoutes from './routes/archiveRoutes.ts';
import healthRoutes from './routes/healthRoutes.ts';
import readingsRoutes from './routes/readingsRoutes.ts';

export async function createApp(): Promise<Express> {
  ensureDatabaseSeeded();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', healthRoutes);
  app.use('/api', readingsRoutes);
  app.use('/api', archiveRoutes);

  if (ENV.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}
