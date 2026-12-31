
import mongoose, { Document, Schema } from "mongoose";

export type ProductStatus = "active" | "inactive";

export interface IProduct extends Document {
  name: string;
  description: string;
  price: number;
  stock: number;
  images: string[];
  category: string;
  business: mongoose.Types.ObjectId;
  status: ProductStatus;
}

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    images: {
      type: [String],
      default: [],
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    business: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

// Useful for marketplace filtering.
productSchema.index({ status: 1, category: 1 });
productSchema.index({ business: 1, createdAt: -1 });

const Product = mongoose.model<IProduct>("Product", productSchema);

export default Product;
