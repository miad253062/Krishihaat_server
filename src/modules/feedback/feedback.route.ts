import express from 'express';
import {
  createFeedbackHandler,
  deleteFeedbackHandler,
  getFeedbackHandler,
} from './feedback.controller.ts';

export const feedbackRouter = express.Router();

// Body parsing scoped to feedback routes so app.ts only needs the mount line.
feedbackRouter.use(express.json());

feedbackRouter.post('/', createFeedbackHandler);
feedbackRouter.get('/', getFeedbackHandler);
feedbackRouter.delete('/:id', deleteFeedbackHandler);
