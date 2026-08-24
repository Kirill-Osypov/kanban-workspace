import { Router, type Router as ExpressRouter } from 'express';
import {
  createBoard,
  deleteBoard,
  getBoard,
  listBoards,
  updateBoard,
} from '../controllers/boardsController.js';

export const boardsRouter: ExpressRouter = Router();

boardsRouter.get('/', listBoards);
boardsRouter.get('/:id', getBoard);
boardsRouter.post('/', createBoard);
boardsRouter.patch('/:id', updateBoard);
boardsRouter.delete('/:id', deleteBoard);
