import mongoose, { Schema, Document } from "mongoose";

export interface IPayment extends Document {
  email: string;
  amount: number;
  reference: string;
  status: "pending" | "success" | "failed" | "refunded";
  currency: string;
  description?: string;
}

const paymentSchema = new Schema<IPayment>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    reference: {
      type: String,
      required: true,
      unique: true,
    },

    status: {
      type: String,
      enum: ["pending", "success", "failed", "refunded"],
      default: "pending",
    },

    currency: {
      type: String,
      default: "NGN",
    },

    description: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const Payment = mongoose.model<IPayment>(
  "Payment",
  paymentSchema
);

export default Payment;