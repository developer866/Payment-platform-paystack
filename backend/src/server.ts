
import "dotenv/config";

import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import paymentRoutes from "./routes/payment.routes";
import authRoutes from "./routes/auth.routes";
import businessRoutes from "./routes/business.routes";
import adminRoutes from "./routes/admin.routes";
import productRoutes from "./routes/product.routes";
import publicRoutes from "./routes/public.routes";
import checkoutRoutes from "./routes/checkout.routes";
import orderPaymentRoutes from "./routes/order-payment.routes";
import connectDB from "./config/database";
import requestLogger from "./middlewares/requestLogger";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(requestLogger);

// Paystack webhook must receive the original raw body.
app.use(
  "/api/payments/webhook",
  express.raw({ type: "application/json" })
);

app.use(express.json());
app.use(cookieParser());

const PORT = process.env.PORT || 4000;

app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Marketplace backend is running",
  });
});

// Existing payment routes remain intact.
app.use("/api/payments", paymentRoutes);

// New authentication routes.
app.use("/api/auth", authRoutes);
app.use("/api/business", businessRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/products", productRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/order-payments", orderPaymentRoutes);
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
