import express from 'express';
import {
  createFeedbackHandler,
  deleteFeedbackHandler,
  getFeedbackHandler,
} from './feedback.controller.ts';

export const feedbackRouter = express.Router();

feedbackRouter.use(express.json());

feedbackRouter.post('/', createFeedbackHandler);
feedbackRouter.get('/', getFeedbackHandler);
feedbackRouter.delete('/:id', deleteFeedbackHandler);
