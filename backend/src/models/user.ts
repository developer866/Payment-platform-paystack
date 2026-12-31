
import mongoose, { Document, Schema } from "mongoose";

export type UserRole = "business" | "super_admin";

export type BusinessStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";
export interface IBusinessLocation {
  latitude: number;
  longitude: number;
}
export interface IUser extends Document {
  name: string;
  businessName?: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  status: BusinessStatus;
  statusReason?: string;
  businessLocation?: IBusinessLocation;
}


const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    businessName: {
      type: String,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: ["business", "super_admin"],
      default: "business",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
      required: true,
    },
    statusReason: {
  type: String,
  trim: true,
},
businessLocation: {
  latitude: {
    type: Number,
    min: -90,
    max: 90,
  },
  longitude: {
    type: Number,
    min: -180,
    max: 180,
  },
},
  },
  {
    timestamps: true,
  }
);

// Only one super admin can exist.
userSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: {
      role: "super_admin",
    },
  }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
