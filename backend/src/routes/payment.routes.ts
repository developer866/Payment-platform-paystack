import { Router } from "express";

import {
  initializePayment,
  verifyPayment,
  getPaymentHistory,
  handlePaystackWebhook,
  getPaymentByReference
} from "../controllers/payment.controller";

const router = Router();

router.post("/initialize", initializePayment);
router.post("/webhook", handlePaystackWebhook);
router.get("/verify/:reference", verifyPayment);
router.get("/", getPaymentHistory);
router.get("/:reference", getPaymentByReference);

export default router;