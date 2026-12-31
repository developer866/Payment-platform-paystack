
import mongoose from "mongoose";
import Payment from "../models/payment";
import Order from "../models/order";

/**
 * Confirms a marketplace order after its payment
 * has been successfully verified with Paystack.
 */
export const confirmMarketplaceOrder = async (
  paymentId: mongoose.Types.ObjectId
): Promise<void> => {
  // Find the successful payment.
  const payment = await Payment.findById(paymentId);

  if (!payment) {
    throw new Error("Payment record not found");
  }

  // Ordinary payments do not have a marketplace order.
  if (!payment.order) {
    return;
  }

  if (payment.status !== "success") {
    throw new Error("Cannot confirm an order with an unsuccessful payment");
  }

  // Retrieve the order linked to this payment.
  const order = await Order.findById(payment.order);

  if (!order) {
    throw new Error("Marketplace order not found");
  }

  // Ensure the payment amount matches the order total.
  if (payment.amount !== order.total) {
    throw new Error("Payment amount does not match order total");
  }

  // Already confirmed: this makes repeated webhook calls safe.
  if (
    order.paymentStatus === "paid" &&
    order.orderStatus === "confirmed"
  ) {
    return;
  }

  // Only confirm orders awaiting payment.
  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      paymentStatus: "pending",
      orderStatus: "awaiting_payment",
    },
    {
      $set: {
        paymentStatus: "paid",
        orderStatus: "confirmed",
        "vendorOrders.$[].status": "confirmed",
      },
    },
    { new: true }
  );

  if (!updatedOrder) {
    // Check whether another request already confirmed it.
    const latestOrder = await Order.findById(order._id);

    if (
      latestOrder?.paymentStatus === "paid" &&
      latestOrder?.orderStatus === "confirmed"
    ) {
      return;
    }

    throw new Error("Unable to confirm marketplace order");
  }
};
