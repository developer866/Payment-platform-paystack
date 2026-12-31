
import { Request, Response } from "express";

import {
  registerBusiness,
  loginUser,
  createSuperAdmin,
} from "../services/auth.service";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: (
    process.env.NODE_ENV === "production" ? "none" : "lax"
  ) as "none" | "lax",
  maxAge: 24 * 60 * 60 * 1000,
  path: "/",
};

// Business registration
export const businessRegister = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      name,
      businessName,
      email,
      phone,
      password,
      businessLocation,
    } = req.body;

    if (!name || !businessName || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "All registration fields are required",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    // Validate business pickup coordinates
    if (
      !businessLocation ||
      typeof businessLocation.latitude !== "number" ||
      typeof businessLocation.longitude !== "number" ||
      !Number.isFinite(businessLocation.latitude) ||
      !Number.isFinite(businessLocation.longitude) ||
      businessLocation.latitude < -90 ||
      businessLocation.latitude > 90 ||
      businessLocation.longitude < -180 ||
      businessLocation.longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid business pickup coordinates are required",
      });
    }

    const user = await registerBusiness({
      name,
      businessName,
      email,
      phone,
      password,
      businessLocation,
    });

    return res.status(201).json({
      success: true,
      message: "Business registration successful. Await admin approval.",
      data: user,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email address already exists",
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
};
// Login
export const login = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const result = await loginUser({ email, password });

    res.cookie(
      "marketplace_token",
      result.token,
      cookieOptions
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
      },
    });
  } catch (error: any) {
    return res.status(401).json({
      success: false,
      message: error.message || "Login failed",
    });
  }
};

// One-time super admin setup
export const superAdminSetup = async (
  req: Request,
  res: Response
) => {
  try {
    const setupKey = req.headers["x-setup-key"];

    if (
      typeof setupKey !== "string" ||
      !process.env.SUPER_ADMIN_SETUP_KEY ||
      setupKey !== process.env.SUPER_ADMIN_SETUP_KEY
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid setup credentials",
      });
    }

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    if (typeof password !== "string" || password.length < 12) {
      return res.status(400).json({
        success: false,
        message: "Admin password must contain at least 12 characters",
      });
    }

    const admin = await createSuperAdmin({
      name,
      email,
      password,
    });

    return res.status(201).json({
      success: true,
      message: "Super admin created successfully",
      data: admin,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Super admin already exists or email is already registered",
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Super admin setup failed",
    });
  }
};

// Logout
export const logout = async (
  req: Request,
  res: Response
) => {
  res.clearCookie("marketplace_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};
