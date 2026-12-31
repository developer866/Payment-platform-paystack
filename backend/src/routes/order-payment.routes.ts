import { Router } from "express";
import { initializeOrderPayment } from "../controllers/order-payemnt.controller";

const router = Router();

router.post("/initialize", initializeOrderPayment);

export default router;