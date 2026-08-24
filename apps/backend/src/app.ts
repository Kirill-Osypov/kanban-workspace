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
      origin: env.corsOrigin,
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
