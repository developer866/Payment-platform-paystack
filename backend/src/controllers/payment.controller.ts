import { Request, Response } from "express";
import { randomUUID } from "crypto";
import Payment from "../models/payment";
import { initializeTransaction } from "../services/paystack.service";
import { verifyTransaction } from "../services/paystack.service";
import crypto from "crypto";
import { verifyPaystackSignature } from "../utils/verify-paystack-signature";
import Order from "../models/order";
import { confirmMarketplaceOrder } from "../services/order-payment.service";

export const initializePayment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body;

    // 1. Validate customer email
    if (!email || typeof email !== "string") {
      res.status(400).json({
        success: false,
        message: "Valid email is required",
      });
      return;
    }

    // 2. Set amount on the backend
    // Temporary fixed amount for learning purposes.
    const amount = 500000; // ₦5,000 in kobo

    // 3. Generate unique transaction reference
    const reference = `PAY_${randomUUID()}`;

    // 4. Save pending payment in MongoDB
    const payment = await Payment.create({
      email,
      amount,
      reference,
      currency: "NGN",
      status: "pending",
    });

    // 5. Initialize transaction with Paystack
    const paystackResponse = await initializeTransaction({
      email,
      amount,
      reference,
      callback_url: `${process.env.FRONTEND_URL}/payment/callback`,
    });

    // 6. Return checkout URL to frontend
    res.status(200).json({
      success: true,
      message: "Payment initialized successfully",
      data: {
        paymentId: payment._id,
        reference: paystackResponse.data.reference,
        authorizationUrl: paystackResponse.data.authorization_url,
      },
    });
  } catch (error) {
    console.error("Payment initialization error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to initialize payment",
    });
  }
};
export const verifyPayment = async (
  req: Request<{ reference: string }>,
  res: Response,
): Promise<void> => {
  try {
    // 1. Get reference from URL parameters
    const { reference } = req.params;

    if (!reference) {
      res.status(400).json({
        success: false,
        message: "Transaction reference is required",
      });
      return;
    }

    // 2. Find payment in our database
    const payment = await Payment.findOne({ reference });

    if (!payment) {
      res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
      return;
    }

    // 3. Prevent unnecessary reprocessing
    if (payment.status === "success") {
      // Reconcile the marketplace order even if
      // the payment was already marked successful.
      await confirmMarketplaceOrder(payment._id);

      res.status(200).json({
        success: true,
        message: "Payment already verified",
        data: payment,
      });
      return;
    }

    // 4. Ask Paystack to verify the transaction
    const paystackResponse = await verifyTransaction(reference);

    const transaction = paystackResponse.data;

    // 5. Validate transaction reference
    if (transaction.reference !== payment.reference) {
      res.status(400).json({
        success: false,
        message: "Transaction reference mismatch",
      });
      return;
    }

    // 6. Validate payment amount
    if (transaction.amount !== payment.amount) {
      res.status(400).json({
        success: false,
        message: "Payment amount mismatch",
      });
      return;
    }

    // 7. Validate currency
    if (transaction.currency !== payment.currency) {
      res.status(400).json({
        success: false,
        message: "Payment currency mismatch",
      });
      return;
    }

    // 8. Check Paystack transaction status
    if (transaction.status !== "success") {
      // Update failed or abandoned transactions
      if (
        transaction.status === "failed" ||
        transaction.status === "abandoned"
      ) {
        await Payment.findOneAndUpdate(
          { _id: payment._id, status: "pending" },
          { status: "failed" },
        );
      }

      res.status(200).json({
        success: false,
        message: "Payment has not been completed",
        paymentStatus: transaction.status,
      });
      return;
    }

    // 9. Update our database
    const updatedPayment = await Payment.findOneAndUpdate(
      {
        _id: payment._id,
        status: "pending",
      },
      {
        status: "success",
      },
      {
        new: true,
      },
    );

    // 10. Handle concurrent verification requests
    if (!updatedPayment) {
      const latestPayment = await Payment.findById(payment._id);

      if (latestPayment?.status === "success") {
        await confirmMarketplaceOrder(latestPayment._id);

        res.status(200).json({
          success: true,
          message: "Payment already verified",
          data: latestPayment,
        });
        return;
      }

      res.status(409).json({
        success: false,
        message: "Payment status changed. Please verify again.",
      });
      return;
    }
    await confirmMarketplaceOrder(updatedPayment._id);
    // 11. Return successful response
    res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      data: updatedPayment,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify payment",
    });
  }
};

export const handlePaystackWebhook = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const signature = req.headers["x-paystack-signature"];

    if (typeof signature !== "string" || !Buffer.isBuffer(req.body)) {
      res.status(400).send("Invalid webhook request");
      return;
    }

    // 1. Validate Paystack signature
    const isValid = verifyPaystackSignature(req.body, signature);

    if (!isValid) {
      res.status(401).send("Invalid signature");
      return;
    }

    // 2. Parse the original request body
    const event = JSON.parse(req.body.toString());

    // 3. Handle successful charge events
    if (event.event !== "charge.success") {
      res.status(200).send("Event received");
      return;
    }

    const transaction = event.data;
    const reference = transaction.reference;

    // 4. Find our internal payment
    const payment = await Payment.findOne({ reference });

    if (!payment) {
      console.warn("Webhook payment not found:", reference);
      res.status(200).send("Event received");
      return;
    }

    // 5. Validate amount and currency
    if (
      transaction.amount !== payment.amount ||
      transaction.currency !== payment.currency
    ) {
      console.error("Webhook payment mismatch:", reference);
      res.status(200).send("Event received");
      return;
    }

    // 6. Independently verify the transaction with Paystack
    const verification = await verifyTransaction(reference);
    const verifiedTransaction = verification.data;

    if (
      verifiedTransaction.status !== "success" ||
      verifiedTransaction.reference !== payment.reference ||
      verifiedTransaction.amount !== payment.amount ||
      verifiedTransaction.currency !== payment.currency
    ) {
      console.error("Webhook transaction verification failed:", reference);
      res.status(200).send("Event received");
      return;
    }

    // 7. Update only pending payments
    const updatedPayment = await Payment.findOneAndUpdate(
      {
        _id: payment._id,
        status: "pending",
      },
      {
        status: "success",
      },
      {
        new: true,
      },
    );

    if (!updatedPayment) {
      console.log("Payment already processed:", reference);
    }

    // Confirm the associated marketplace order.
    // If this fails, the catch block returns 500,
    // allowing Paystack to retry the webhook.
    const successfulPayment = updatedPayment || payment;

    if (successfulPayment.status === "success") {
      await confirmMarketplaceOrder(successfulPayment._id);
    }

    // 8. Acknowledge the webhook
    res.status(200).send("Webhook processed successfully");
  } catch (error) {
    console.error("Webhook processing error:", error);

    // Non-2xx response allows Paystack to retry.
    res.status(500).send("Webhook processing failed");
  }
};

export const getPaymentHistory = async (req: Request, res: Response) => {
  try {
    // 1. Get query parameters
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const status = req.query.status as string;
    const sort = req.query.sort === "oldest" ? 1 : -1;

    // 2. Calculate how many records to skip
    const skip = (page - 1) * limit;

    // 3. Build filter
    const filter: Record<string, unknown> = {};

    if (status) {
      const allowedStatuses = ["pending", "success", "failed", "refunded"];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment status",
        });
      }

      filter.status = status;
    }

    // 4. Fetch payments and total count
    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .sort({ createdAt: sort })
        .skip(skip)
        .limit(limit)
        .lean(),

      Payment.countDocuments(filter),
    ]);

    // 5. Calculate pagination information
    return res.status(200).json({
      success: true,
      message: "Payment history retrieved successfully",
      data: {
        payments,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page * limit < total,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    console.error("Payment history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve payment history",
    });
  }
};

export const getPaymentByReference = async (req: Request, res: Response) => {
  try {
    const { reference } = req.params;

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: "Payment reference is required",
      });
    }

    const payment = await Payment.findOne({ reference }).lean();

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment retrieved successfully",
      data: payment,
    });
  } catch (error) {
    console.error("Get payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve payment",
    });
  }
};
