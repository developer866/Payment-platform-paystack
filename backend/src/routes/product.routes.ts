
import { Router } from "express";

import {
  createProduct,
  getMyProducts,
  updateProduct,
  deleteProduct,
} from "../controllers/product.controller";

import { authenticate }from "../middlewares/authenticate";
import { authorize } from "../middlewares/authorize";

const router = Router();

// All product management routes require an approved business.
router.use(authenticate);
router.use(authorize("business"));

router.post("/", createProduct);
router.get("/my-products", getMyProducts);
router.patch("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;
