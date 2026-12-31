export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: "business" | "super_admin";
        status: "pending" | "approved" | "rejected" | "suspended";
      };
    }
  }
}