import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { buildContainer } from './presentation/container';
import { errorMiddleware } from './presentation/middleware';
import { buildApiRouter } from './presentation/routes';

/**
 * Builds the Express application without binding a network port.
 * Shared between the standalone Node server (main.ts) and serverless
 * entrypoints (e.g. Vercel's api/index.ts).
 */
export async function createApp(): Promise<Express> {
  const app = express();

  // Allow iframe embedding in Arena live preview without X-Frame-Options blocks
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.removeHeader('X-Frame-Options');
    next();
  });

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));
  app.use(cookieParser());

  const container = await buildContainer();
  app.use('/api', buildApiRouter(container));

  // Serve compiled React SPA from public_app/
  const clientBundleDir = path.resolve(process.cwd(), 'public_app');
  if (fs.existsSync(clientBundleDir)) {
    app.use(express.static(clientBundleDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(clientBundleDir, 'index.html'));
    });
  }

  app.use(errorMiddleware);

  return app;
}
