import { Router } from "express";
import { batchRouter } from "../modules/batches/batch.route.ts";
import { cropRouter } from "../modules/crops/crop.route.ts";
import { userRouter } from "../modules/users/user.route.ts";

const router = Router();

router.use('/batch', batchRouter);
router.use('/crop', cropRouter);
router.use('/user', userRouter);


export default router;