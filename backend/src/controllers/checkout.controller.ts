import { Request, Response } from "express";
import mongoose from "mongoose";
import { randomBytes, createHash } from "crypto";

import Product from "../models/product";
import User from "../models/user";
import Order from "../models/order";

// Calculate straight-line distance between two coordinates.
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const earthRadius = 6371;

  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180;

  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lon2 - lon1);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(longitudeDifference / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
};

const isValidCoordinate = (
  latitude: unknown,
  longitude: unknown
): boolean => {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
};

export const createGuestCheckout = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      customer,
      deliveryAddress,
      deliveryLocation,
      items,
    } = req.body;

    // 1. Validate customer information.
    if (
      !customer?.name?.trim() ||
      !customer?.email?.trim() ||
      !customer?.phone?.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Customer name, email and phone are required.",
      });
      return;
    }

    const email = String(customer.email).trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
      return;
    }

    // 2. Validate delivery address.
    if (
      !deliveryAddress?.street?.trim() ||
      !deliveryAddress?.city?.trim() ||
      !deliveryAddress?.state?.trim() ||
      !deliveryAddress?.country?.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Complete delivery address is required.",
      });
      return;
    }

    // 3. Validate delivery coordinates.
    if (
      !isValidCoordinate(
        deliveryLocation?.latitude,
        deliveryLocation?.longitude
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Valid delivery coordinates are required.",
      });
      return;
    }

    // 4. Validate cart items.
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({
        success: false,
        message: "Your shopping cart is empty.",
      });
      return;
    }

    if (items.length > 50) {
      res.status(400).json({
        success: false,
        message: "Too many different products in one order.",
      });
      return;
    }

    const quantities = new Map<string, number>();

    for (const item of items) {
      if (
        !item?.productId ||
        !mongoose.isValidObjectId(item.productId) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid product ID or quantity.",
        });
        return;
      }

      const id = String(item.productId);

      quantities.set(
        id,
        (quantities.get(id) || 0) + item.quantity
      );
    }

    // 5. Retrieve actual products from MongoDB.
    const productIds = [...quantities.keys()];

    const products = await Product.find({
      _id: { $in: productIds },
      status: "active",
    });

    if (products.length !== productIds.length) {
      res.status(400).json({
        success: false,
        message: "One or more products are unavailable.",
      });
      return;
    }

    // 6. Retrieve approved businesses.
    const businessIds = [
      ...new Set(products.map((product) => product.business.toString())),
    ];

    const businesses = await User.find({
      _id: { $in: businessIds },
      role: "business",
      status: "approved",
    }).select("name businessName businessLocation");

    if (businesses.length !== businessIds.length) {
      res.status(400).json({
        success: false,
        message: "One or more businesses are no longer available.",
      });
      return;
    }

    const businessMap = new Map(
      businesses.map((business) => [
        business._id.toString(),
        business,
      ])
    );

    // 7. Read delivery pricing configuration.
    const baseFee = Number(process.env.DELIVERY_BASE_FEE_KOBO);
    const perKmFee = Number(process.env.DELIVERY_PER_KM_FEE_KOBO);

    if (
      !Number.isSafeInteger(baseFee) ||
      !Number.isSafeInteger(perKmFee) ||
      baseFee < 0 ||
      perKmFee < 0
    ) {
      res.status(500).json({
        success: false,
        message: "Delivery pricing is not configured correctly.",
      });
      return;
    }

    // 8. Group products by business.
    const groupedOrders = new Map<string, any>();

    let subtotal = 0;
    let deliveryFee = 0;

    for (const product of products) {
      const productId = product._id.toString();
      const quantity = quantities.get(productId)!;

      if (product.stock < quantity) {
        res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}.`,
        });
        return;
      }

      const businessId = product.business.toString();
      const business = businessMap.get(businessId);

      if (!business) {
        res.status(400).json({
          success: false,
          message: "A product's business could not be found.",
        });
        return;
      }

      const location = business.businessLocation;

      if (
        !isValidCoordinate(
          location?.latitude,
          location?.longitude
        )
      ) {
        res.status(400).json({
          success: false,
          message: `${business.businessName || business.name} has not configured its pickup location.`,
        });
        return;
      }

      const lineTotal = product.price * quantity;

      if (!Number.isSafeInteger(lineTotal)) {
        res.status(400).json({
          success: false,
          message: "Product total is outside the supported amount range.",
        });
        return;
      }

      const group = groupedOrders.get(businessId) || {
        business: business._id,
        businessName: business.businessName || business.name,
        items: [],
        subtotal: 0,
        deliveryFee: 0,
        total: 0,
      };

      group.items.push({
        product: product._id,
        productName: product.name,
        productImage: product.images?.[0] || "",
        unitPrice: product.price,
        quantity,
        lineTotal,
      });

      group.subtotal += lineTotal;

      groupedOrders.set(businessId, group);
      subtotal += lineTotal;
    }

    // 9. Calculate delivery fee separately for each business.
    const vendorOrders = [];

    for (const [businessId, group] of groupedOrders.entries()) {
      const business = businessMap.get(businessId)!;
      const location = business.businessLocation!;

      const distance = calculateDistance(
        location.latitude,
        location.longitude,
        deliveryLocation.latitude,
        deliveryLocation.longitude
      );

      // Round distance up to the next kilometre.
      const billableDistance = Math.ceil(distance);

      const vendorDeliveryFee =
        baseFee + billableDistance * perKmFee;

      if (
        !Number.isSafeInteger(vendorDeliveryFee) ||
        !Number.isSafeInteger(group.subtotal)
      ) {
        res.status(400).json({
          success: false,
          message: "Order amount is outside the supported range.",
        });
        return;
      }

      group.deliveryFee = vendorDeliveryFee;
      group.total = group.subtotal + vendorDeliveryFee;

      deliveryFee += vendorDeliveryFee;

      vendorOrders.push(group);
    }

    const total = subtotal + deliveryFee;

    if (
      !Number.isSafeInteger(total) ||
      total <= 0
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid order total.",
      });
      return;
    }

    // 10. Generate a secure guest tracking token.
    const trackingToken = randomBytes(32).toString("hex");

    const trackingTokenHash = createHash("sha256")
      .update(trackingToken)
      .digest("hex");

    const orderNumber =
      `ORD-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    // 11. Create parent order.
    const order = await Order.create({
      orderNumber,

      customer: {
        name: String(customer.name).trim(),
        email,
        phone: String(customer.phone).trim(),
      },

      deliveryAddress: {
        street: String(deliveryAddress.street).trim(),
        city: String(deliveryAddress.city).trim(),
        state: String(deliveryAddress.state).trim(),
        country: String(deliveryAddress.country).trim(),
        additionalInformation:
          deliveryAddress.additionalInformation?.trim() || "",
      },

      vendorOrders,

      subtotal,
      deliveryFee,
      total,

      paymentStatus: "pending",
      orderStatus: "awaiting_payment",

      guestTrackingTokenHash: trackingTokenHash,
    });

    // 12. Return the order and tracking token.
    const orderData = order.toObject();
    const { guestTrackingTokenHash: _, ...safeOrder } = orderData;

    res.status(201).json({
      success: true,
      message: "Checkout order created successfully.",
      data: {
        order: safeOrder,
        trackingToken,
      },
    });
  } catch (error) {
    console.error("Guest checkout error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create checkout order.",
    });
  }
};