import { Router } from "express";
import { cropRouter } from "../modules/crops/crop.route.ts";

const router = Router();

router.use('/crop', cropRouter);


export default router;