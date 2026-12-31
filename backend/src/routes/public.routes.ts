
import { Router } from "express";

import {
  getPublicProducts,
  getPublicProductById,
  getPublicBusinesses,
  getPublicBusinessById,
  getPublicBusinessProducts,
} from "../controllers/public.controller";

const router = Router();

// Public product catalogue
router.get("/products", getPublicProducts);
router.get("/products/:id", getPublicProductById);

// Public business directory
router.get("/businesses", getPublicBusinesses);
router.get("/businesses/:id/products", getPublicBusinessProducts);
router.get("/businesses/:id", getPublicBusinessById);

export default router;
