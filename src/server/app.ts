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
  app.locals.container = container;
  app.use('/api', buildApiRouter(container));

  // Public shared invitation page (renders the exact standalone invitation HTML)
  app.get('/i/:slug', (req, res, next) => {
    try {
      const html = container.shareService.renderPublicInvitation(String(req.params.slug));
      if (!html) {
        res
          .status(404)
          .type('html')
          .send(
            '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>دعوت‌نامه پیدا نشد | LetsDate</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fcf9f4;color:#590907;font-family:Tahoma,sans-serif;text-align:center;padding:24px"><div><div style="font-size:48px;margin-bottom:12px">💔</div><h1 style="margin:0 0 8px;font-size:22px">دعوت‌نامه پیدا نشد</h1><p style="margin:0;color:#64675b;font-size:14px;line-height:1.8">ممکن است لینک اشتباه باشد یا این دعوت‌نامه حذف شده باشد.</p></div></body></html>'
          );
        return;
      }
      res.type('html').send(html);
    } catch (e) {
      next(e);
    }
  });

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
