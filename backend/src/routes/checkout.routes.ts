import { Router } from "express";
import { createGuestCheckout } from "../controllers/checkout.controller";

const router = Router();

router.post("/", createGuestCheckout);

export default router;