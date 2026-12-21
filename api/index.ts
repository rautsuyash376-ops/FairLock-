import type { Request, Response } from 'express';
import { createApiApp } from '../backend/app.ts';
import { dbReady } from '../backend/db.ts';

const app = createApiApp();

export default async function handler(req: Request, res: Response) {
  await dbReady;
  return app(req, res);
}
