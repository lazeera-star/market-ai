import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createDatabase } from './server/db.ts';
import { createApp } from './server/app.ts';

async function startServer(): Promise<void> {
  const db = createDatabase();
  const app = createApp(db);
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = app.listen(port, '0.0.0.0', () => {
    console.log(`MarketMate AI server listening on http://0.0.0.0:${port}`);
  });

  const shutdown = () => {
    httpServer.close(() => {
      db.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start MarketMate AI server:', err);
  process.exit(1);
});
