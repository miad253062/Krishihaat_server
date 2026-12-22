import express from 'express';
import { getAllUsersHandler, updateUserHandler } from './user.controller.ts';

export const userRouter = express.Router();

userRouter.use(express.json());

userRouter.get('/', getAllUsersHandler);
userRouter.patch('/:id', updateUserHandler);
