
import { Router } from "express";

import {
  getBusinesses,
  getBusinessById,
  approveBusiness,
  rejectBusiness,
  suspendBusiness,
  reactivateBusiness,
} from "../controllers/admin.controller";


import { authenticate } from "../middlewares/authenticate";

import { authorize } from "../middlewares/authorize";

const router = Router();

// Every route below requires an authenticated super admin.
router.use(authenticate);
router.use(authorize("super_admin"));

router.get("/businesses", getBusinesses);
router.get("/businesses/:id", getBusinessById);

router.patch("/businesses/:id/approve", approveBusiness);
router.patch("/businesses/:id/reject", rejectBusiness);
router.patch("/businesses/:id/suspend", suspendBusiness);
router.patch("/businesses/:id/reactivate", reactivateBusiness);

export default router;
