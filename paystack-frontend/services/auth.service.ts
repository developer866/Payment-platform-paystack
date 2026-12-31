import api from "./api";

export interface RegisterBusinessData {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  name: string;
  businessName?: string;
  email: string;
  phone?: string;
  role: "business" | "super_admin";
  status: "pending" | "approved" | "rejected" | "suspended";
}

// Register business
export const registerBusiness = async (
  data: RegisterBusinessData
) => {
  const response = await api.post(
    "/auth/business/register",
    data
  );

  return response.data;
};

// Login
export const loginUser = async (data: LoginData) => {
  const response = await api.post("/auth/login", data);

  return response.data as {
    success: boolean;
    message: string;
    data: {
      user: AuthUser;
    };
  };
};

// Logout
export const logoutUser = async () => {
  const response = await api.post("/auth/logout");

  return response.data;
};