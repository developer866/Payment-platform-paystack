import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/user";

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies?.marketplace_token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(token, secret) as {
      id: string;
      role: "business" | "super_admin";
    };

    // Fetch the current account, not just the JWT claims.
    const user = await User.findById(decoded.id);

    if (!user || user.role !== decoded.role) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication",
      });
    }

    if (
      user.role === "business" &&
      ["rejected", "suspended"].includes(user.status)
    ) {
      return res.status(403).json({
        success: false,
        message: "Your business account is not active",
      });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      status: user.status,
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }
};