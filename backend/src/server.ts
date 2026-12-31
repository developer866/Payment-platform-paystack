import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import paymentRoutes from "./routes/payment.routes";
import connectDB from "./config/database";
import requestLogger from "./middlewares/requestLogger";
dotenv.config();

const app = express();

app.use(helmet());
app.use(cors());
app.use(requestLogger)
// Webhook must receive the original raw request body
app.use(
  "/api/payments/webhook",
  express.raw({ type: "application/json" })
);
app.use(express.json());

const PORT = process.env.PORT || 4000;

app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Paystack backend is running",
  });
});
app.use("/api/payments", paymentRoutes);

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();