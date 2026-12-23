import { Router } from "express";
import { adminRouter } from "../modules/admin/admin.route.ts";
import { batchRouter } from "../modules/batches/batch.route.ts";
import { cropRouter } from "../modules/crops/crop.route.ts";
import { feedbackRouter } from "../modules/feedback/feedback.route.ts";
import { orderRouter } from "../modules/orders/order.route.ts";
import { operatorRouter } from "../modules/operator/operator.route.ts";
import { paymentRouter } from "../modules/payments/payment.route.ts";
import { userRouter } from "../modules/users/user.route.ts";
import { chartRouter } from "../modules/ai/ai.route.ts";

const router = Router();

router.use('/admin', adminRouter);
router.use('/batch', batchRouter);
router.use('/crop', cropRouter);
router.use('/feedback', feedbackRouter);
router.use('/order', orderRouter);
router.use('/operator', operatorRouter);
router.use('/payment', paymentRouter);
router.use('/user', userRouter);
router.use('/ai', chartRouter);


export default router;