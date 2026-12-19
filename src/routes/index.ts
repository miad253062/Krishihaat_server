import { Router } from "express";
import { cropRouter } from "../modules/crops/crop.route.ts";
import { userRouter } from "../modules/users/user.route.ts";

const router = Router();

router.use('/crop', cropRouter);
router.use('/user', userRouter);


export default router;