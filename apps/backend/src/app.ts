import express, { type Express } from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { boardsRouter } from './routes/boards.js';
import { cardsRouter } from './routes/cards.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);

        const isAllowed =
          origin === 'http://localhost:3000' ||
          origin === env.corsOrigin ||
          (origin.includes('kanban-workspace-frontend') && origin.endsWith('.vercel.app'));

        if (isAllowed) {
          callback(null, true);
        } else {
          callback(
            new Error(
              `Blocked by CORS policy: The origin '${origin}' is not allowed to access this server.`,
            ),
          );
        }
      },
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/boards', boardsRouter);
  app.use('/api/cards', cardsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
