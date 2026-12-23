import { Router, json } from 'express';
import { harvestAssistantHandler } from './ai.controller.ts';

export const chartRouter = Router();

// Parse the JSON body so req.body.message exists.
chartRouter.use(json());

chartRouter.post('/harvest-assistant', harvestAssistantHandler);
