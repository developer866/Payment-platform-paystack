import { Request, Response, NextFunction } from "express";

type AllowedRole = "business" | "super_admin";

export const authorize = (...roles: AllowedRole[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
      });
    }

    if (
      req.user.role === "business" &&
      req.user.status !== "approved"
    ) {
      return res.status(403).json({
        success: false,
        message: "Your business must be approved before accessing this feature",
      });
    }

    next();
  };
};