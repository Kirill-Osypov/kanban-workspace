import { Router, type Router as ExpressRouter } from 'express';
import {
  createCard,
  deleteCard,
  getCard,
  listCards,
  moveCardHandler,
  updateCard,
} from '../controllers/cardsController.js';

export const cardsRouter: ExpressRouter = Router();

cardsRouter.get('/', listCards);
cardsRouter.get('/:id', getCard);
cardsRouter.post('/', createCard);
cardsRouter.patch('/:id/move', moveCardHandler);
cardsRouter.patch('/:id', updateCard);
cardsRouter.delete('/:id', deleteCard);
