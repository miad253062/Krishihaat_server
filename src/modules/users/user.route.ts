import express from 'express';
import { getAllUsersHandler, updateUserHandler } from './user.controller.ts';

export const userRouter = express.Router();

// Body parsing scoped to user routes so app.ts only needs the mount line.
userRouter.use(express.json());

userRouter.get('/', getAllUsersHandler);
userRouter.patch('/:id', updateUserHandler);
