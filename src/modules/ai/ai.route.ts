import { Router, json } from 'express';
import { harvestAssistantHandler } from './ai.controller.ts';

export const chartRouter = Router();

chartRouter.use(json());

chartRouter.post('/harvest-assistant', harvestAssistantHandler);
