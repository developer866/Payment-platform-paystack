
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User, {
  IBusinessLocation,
  IUser,
  UserRole,
} from "../models/user";

interface RegisterBusinessData {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  password: string;
  businessLocation: IBusinessLocation;
}

interface LoginData {
  email: string;
  password: string;
}

interface SuperAdminData {
  name: string;
  email: string;
  password: string;
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
};

// Generate authentication token
export const generateAuthToken = (user: IUser): string => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    {
      expiresIn: "1d",
    }
  );
};

// Remove password from account responses
export const formatUser = (user: IUser) => {
  return {
    id: user._id.toString(),
    name: user.name,
    businessName: user.businessName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
  };
};

// Business registration
export const registerBusiness = async (
  data: RegisterBusinessData
) => {
  const email = data.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("An account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);

  const user = await User.create({
    name: data.name.trim(),
    businessName: data.businessName.trim(),
    email,
    phone: data.phone.trim(),
    password: hashedPassword,
    role: "business",
    status: "pending",
    businessLocation: data.businessLocation,
  });

  return formatUser(user);
};

// Login
export const loginUser = async (data: LoginData) => {
  const email = data.email.trim().toLowerCase();

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const passwordIsValid = await bcrypt.compare(
    data.password,
    user.password
  );

  if (!passwordIsValid) {
    throw new Error("Invalid email or password");
  }

  if (
    user.role === "business" &&
    ["rejected", "suspended"].includes(user.status)
  ) {
    throw new Error("Your business account cannot currently access the platform");
  }

  const token = generateAuthToken(user);

  return {
    user: formatUser(user),
    token,
  };
};

// One-time super admin registration
export const createSuperAdmin = async (
  data: SuperAdminData
) => {
  const existingAdmin = await User.findOne({
    role: "super_admin",
  });

  if (existingAdmin) {
    throw new Error("Super admin has already been registered");
  }

  const email = data.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("An account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);

  const admin = await User.create({
    name: data.name.trim(),
    email,
    password: hashedPassword,
    role: "super_admin" as UserRole,
    status: "approved",
  });

  return formatUser(admin);
};
