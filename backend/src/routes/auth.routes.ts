
import { Router } from "express";

import {
  businessRegister,
  login,
  superAdminSetup,
  logout,
} from "../controllers/auth.controller";

const router = Router();

router.post("/business/register", businessRegister);

router.post("/login", login);

router.post("/super-admin/setup", superAdminSetup);

router.post("/logout", logout);

export default router;
