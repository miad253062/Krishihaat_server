import express from 'express';
import { getOperatorStatsHandler } from './operator.controller.ts';

export const operatorRouter = express.Router();

operatorRouter.use(express.json());

operatorRouter.get('/stats', getOperatorStatsHandler);
