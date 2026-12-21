import type { Request, Response } from 'express';
import { createApiApp } from '../backend/app.ts';
import { ensureDbReady } from '../backend/db.ts';

const app = createApiApp();

export default async function handler(req: Request, res: Response) {
  try {
    await ensureDbReady();
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeMsg = rawMsg.replace(/postgres(?:ql)?:\/\/\S+/gi, '[database-url]');
    console.error('[FairLock Vercel DB Error]', safeMsg);
    res.status(500).json({
      error: `Database initialization failed (${safeMsg}). Check DATABASE_URL in Vercel Settings.`,
    });
    return;
  }

  return new Promise<void>((resolve) => {
    res.on('finish', resolve);
    res.on('close', resolve);
    app(req, res);
  });
}
