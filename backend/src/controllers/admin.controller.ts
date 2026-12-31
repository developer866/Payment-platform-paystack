
import { Request, Response } from "express";
import mongoose from "mongoose";
import User from "../models/user";

// Escape special characters before using user input in a regex.
const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET ALL BUSINESSES
export const getBusinesses = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;

    const filter: Record<string, any> = {
      role: "business",
    };

    if (
      status &&
      ["pending", "approved", "rejected", "suspended"].includes(status)
    ) {
      filter.status = status;
    }

    if (search?.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), "i");

      filter.$or = [
        { name: searchRegex },
        { businessName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ];
    }

    const [businesses, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Businesses retrieved successfully",
      data: businesses,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get businesses error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve businesses",
    });
  }
};

// GET ONE BUSINESS
export const getBusinessById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    const business = await User.findOne({
      _id: id,
      role: "business",
    }).select("-password");

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Business retrieved successfully",
      data: business,
    });
  } catch (error) {
    console.error("Get business error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve business",
    });
  }
};

// APPROVE BUSINESS
export const approveBusiness = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    const business = await User.findOne({
      _id: id,
      role: "business",
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    if (business.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Only pending businesses can be approved. Current status: ${business.status}`,
      });
    }

    business.status = "approved";
    business.statusReason = undefined;

    await business.save();

    return res.status(200).json({
      success: true,
      message: "Business approved successfully",
      data: {
        id: business._id,
        businessName: business.businessName,
        status: business.status,
      },
    });
  } catch (error) {
    console.error("Approve business error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to approve business",
    });
  }
};

// REJECT BUSINESS
export const rejectBusiness = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    if (typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "A rejection reason is required",
      });
    }

    const business = await User.findOne({
      _id: id,
      role: "business",
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    if (business.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending businesses can be rejected",
      });
    }

    business.status = "rejected";
    business.statusReason = reason.trim();

    await business.save();

    return res.status(200).json({
      success: true,
      message: "Business rejected successfully",
      data: {
        id: business._id,
        status: business.status,
        statusReason: business.statusReason,
      },
    });
  } catch (error) {
    console.error("Reject business error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reject business",
    });
  }
};

// SUSPEND BUSINESS
export const suspendBusiness = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    if (typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "A suspension reason is required",
      });
    }

    const business = await User.findOne({
      _id: id,
      role: "business",
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    if (business.status !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Only approved businesses can be suspended",
      });
    }

    business.status = "suspended";
    business.statusReason = reason.trim();

    await business.save();

    return res.status(200).json({
      success: true,
      message: "Business suspended successfully",
      data: {
        id: business._id,
        status: business.status,
        statusReason: business.statusReason,
      },
    });
  } catch (error) {
    console.error("Suspend business error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to suspend business",
    });
  }
};

// REACTIVATE BUSINESS
export const reactivateBusiness = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    const business = await User.findOne({
      _id: id,
      role: "business",
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    if (business.status !== "suspended") {
      return res.status(400).json({
        success: false,
        message: "Only suspended businesses can be reactivated",
      });
    }

    business.status = "approved";
    business.statusReason = undefined;

    await business.save();

    return res.status(200).json({
      success: true,
      message: "Business reactivated successfully",
      data: {
        id: business._id,
        status: business.status,
      },
    });
  } catch (error) {
    console.error("Reactivate business error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reactivate business",
    });
  }
};
