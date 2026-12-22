import express from 'express';
import { getAllUsersHandler, updateUserHandler } from './user.controller.ts';
import { verifyToken, verifyAdmin } from '../../middlewares/auth.middleware.ts';

export const userRouter = express.Router();

userRouter.use(express.json());

userRouter.get('/', verifyToken, verifyAdmin, getAllUsersHandler);
userRouter.patch('/:id', verifyToken, verifyAdmin, updateUserHandler);
