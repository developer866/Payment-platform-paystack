import { Router } from "express";
import { updateBusinessLocation } from "../controllers/business.controller";
import { authenticate } from "../middlewares/authenticate";
import { authorize } from "../middlewares/authorize";

const router = Router();

router.patch(
  "/profile/location",
  authenticate,
  authorize("business"),
  updateBusinessLocation
);

export default router;
