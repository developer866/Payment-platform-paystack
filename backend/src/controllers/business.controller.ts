import { Request, Response } from "express";
import User from "../models/user";

export const updateBusinessLocation = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { latitude, longitude } = req.body?.businessLocation || {};

  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    res.status(400).json({
      success: false,
      message: "Valid business pickup coordinates are required.",
    });
    return;
  }

  try {
    const business = await User.findOneAndUpdate(
      { _id: req.user!.id, role: "business" },
      { $set: { businessLocation: { latitude, longitude } } },
      { new: true, runValidators: true }
    ).select("businessLocation");

    if (!business) {
      res.status(404).json({
        success: false,
        message: "Business account not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Business pickup location updated successfully.",
      data: { businessLocation: business.businessLocation },
    });
  } catch (error) {
    console.error("Business location update error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update business pickup location.",
    });
  }
};
