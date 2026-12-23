import express from 'express';
import { verifyOperator, verifyToken } from '../../middlewares/auth.middleware.ts';
import { getOperatorStatsHandler } from './operator.controller.ts';

export const operatorRouter = express.Router();

operatorRouter.use(express.json());

operatorRouter.get('/stats', verifyToken, verifyOperator, getOperatorStatsHandler);
