
import { Request, Response } from "express";
import { randomUUID, createHash, timingSafeEqual } from "crypto";
import mongoose from "mongoose";

import Order from "../models/order";
import Payment from "../models/payment";
import { initializeTransaction } from "../services/paystack.service";

export const initializeOrderPayment = async (
  req: Request,
  res: Response
): Promise<void> => {
  let paymentId: mongoose.Types.ObjectId | undefined;

  try {
    const { orderId, trackingToken } = req.body;

    // 1. Validate input.
    if (
      !orderId ||
      !mongoose.isValidObjectId(orderId) ||
      typeof trackingToken !== "string" ||
      !trackingToken.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Valid order ID and tracking token are required",
      });
      return;
    }

    // 2. Find the order and retrieve its hidden tracking-token hash.
    const order = await Order.findById(orderId).select(
      "+guestTrackingTokenHash"
    );

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Order not found",
      });
      return;
    }

    // 3. Verify that the customer owns this guest order.
    const suppliedTokenHash = createHash("sha256")
      .update(trackingToken)
      .digest();

    const storedTokenHash = Buffer.from(
      order.guestTrackingTokenHash || "",
      "hex"
    );

    if (
      storedTokenHash.length !== suppliedTokenHash.length ||
      !timingSafeEqual(storedTokenHash, suppliedTokenHash)
    ) {
      res.status(403).json({
        success: false,
        message: "Invalid order tracking token",
      });
      return;
    }

    // 4. Prevent payment for an already-paid order.
    if (order.paymentStatus === "paid") {
      res.status(409).json({
        success: false,
        message: "This order has already been paid for",
      });
      return;
    }

    if (order.orderStatus !== "awaiting_payment") {
      res.status(400).json({
        success: false,
        message: "This order is not awaiting payment",
      });
      return;
    }

    // 5. Validate the order total.
    if (!Number.isSafeInteger(order.total) || order.total <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid order amount",
      });
      return;
    }

    // 6. Prevent another pending payment initialization.
    const existingPendingPayment = await Payment.findOne({
      order: order._id,
      status: "pending",
    });

    if (existingPendingPayment) {
      res.status(409).json({
        success: false,
        message:
          "A payment is already pending for this order. Verify its reference before trying again.",
        data: {
          reference: existingPendingPayment.reference,
        },
      });
      return;
    }

    // 7. Create a unique Paystack reference.
    const reference = `PAY_${randomUUID()}`;

    // 8. Save payment in MongoDB.
    const payment = await Payment.create({
      email: order.customer.email,
      amount: order.total,
      reference,
      currency: "NGN",
      description: `Marketplace order ${order.orderNumber}`,
      order: order._id,
      status: "pending",
    });

    paymentId = payment._id;

    // 9. Initialize Paystack using the actual order total.
    const paystackResponse = await initializeTransaction({
      email: order.customer.email,
      amount: order.total,
      reference,
      callback_url: `${process.env.FRONTEND_URL}/payment/callback`,
    });

    // 10. Return checkout information.
    res.status(200).json({
      success: true,
      message: "Order payment initialized successfully",
      data: {
        orderId: order._id,
        paymentId: payment._id,
        reference: paystackResponse.data.reference,
        authorizationUrl: paystackResponse.data.authorization_url,
        amount: order.total,
      },
    });
  } catch (error) {
    console.error("Order payment initialization error:", error);

    // If Paystack initialization failed, don't leave
    // the payment record permanently pending.
    if (paymentId) {
      await Payment.findOneAndUpdate(
        {
          _id: paymentId,
          status: "pending",
        },
        {
          status: "failed",
        }
      ).catch((updateError) => {
        console.error("Unable to update failed payment:", updateError);
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to initialize order payment",
    });
  }
};
