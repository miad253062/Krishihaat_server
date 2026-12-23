import express from 'express';
import { verifyAdmin, verifyToken } from '../../middlewares/auth.middleware.ts';
import { getAllUsersHandler, updateUserHandler } from './user.controller.ts';

export const userRouter = express.Router();

userRouter.use(express.json());

userRouter.get('/', verifyToken, getAllUsersHandler);
userRouter.patch('/:id', verifyToken, verifyAdmin, updateUserHandler);
