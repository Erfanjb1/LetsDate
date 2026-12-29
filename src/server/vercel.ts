import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Express } from 'express';
import { createApp } from './app';

let appPromise: Promise<Express> | null = null;

function getApp(): Promise<Express> {
  if (!appPromise) {
    appPromise = createApp().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

/**
 * Vercel rewrites deliver the request either with the original `/api/...`
 * path or rewritten to `/api/index`. Restore the API prefix in every case.
 */
function normalizeApiUrl(rawUrl: string): string {
  const url = rawUrl || '/';
  if (url === '/api/index' || url.startsWith('/api/index?') || url.startsWith('/api/index/')) {
    return '/api' + url.slice('/api/index'.length);
  }
  if (url === '/api' || url.startsWith('/api/') || url.startsWith('/api?')) {
    return url;
  }
  // Public invitation pages (/i/:slug) are also served by this function.
  if (url === '/i' || url.startsWith('/i/') || url.startsWith('/i?')) {
    return url;
  }
  return '/api' + (url.startsWith('/') ? url : `/${url}`);
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const app = await getApp();
  req.url = normalizeApiUrl(req.url || '/');

  await new Promise<void>((resolve, reject) => {
    res.once('finish', resolve);
    res.once('error', reject);
    app(req as never, res as never);
  });
}
