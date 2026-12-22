import express from 'express';
import { getOperatorStatsHandler } from './operator.controller.ts';
import { verifyToken, verifyOperator } from '../../middlewares/auth.middleware.ts';

export const operatorRouter = express.Router();

operatorRouter.use(express.json());

operatorRouter.get('/stats', verifyToken, verifyOperator, getOperatorStatsHandler);
