import express from 'express';
import { getOperatorStatsHandler } from './operator.controller.ts';

export const operatorRouter = express.Router();

// Body parsing scoped to operator routes so app.ts only needs the mount line.
operatorRouter.use(express.json());

operatorRouter.get('/stats', getOperatorStatsHandler);
