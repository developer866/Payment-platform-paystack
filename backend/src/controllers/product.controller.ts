
import { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/product";

// CREATE PRODUCT
export const createProduct = async (req: Request, res: Response) => {
  try {
    const { name, description, price, stock, images, category } = req.body;

    if (
      !name?.trim() ||
      !description?.trim() ||
      !category?.trim() ||
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, description, price and category are required",
      });
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      (stock !== undefined &&
        (!Number.isInteger(Number(stock)) || Number(stock) < 0))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price or stock quantity",
      });
    }

    if (
      images !== undefined &&
      (!Array.isArray(images) ||
        !images.every((image) => typeof image === "string"))
    ) {
      return res.status(400).json({
        success: false,
        message: "Images must be an array of image URLs",
      });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      stock: stock === undefined ? 0 : Number(stock),
      images: images || [],
      category: category.trim(),
      business: req.user!.id,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    console.error("Create product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create product",
    });
  }
};

// GET MY PRODUCTS
export const getMyProducts = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {
      business: req.user!.id,
    };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Your products retrieved successfully",
      data: products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get my products error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve products",
    });
  }
};

// UPDATE PRODUCT
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "price",
      "stock",
      "images",
      "category",
      "status",
    ];

    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid update fields provided",
      });
    }

    if (
      updates.name !== undefined &&
      (typeof updates.name !== "string" || !updates.name.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Product name cannot be empty",
      });
    }

    if (
      updates.description !== undefined &&
      (typeof updates.description !== "string" ||
        !updates.description.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Product description cannot be empty",
      });
    }

    if (
      updates.category !== undefined &&
      (typeof updates.category !== "string" || !updates.category.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Product category cannot be empty",
      });
    }

    if (updates.price !== undefined) {
      const price = Number(updates.price);

      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be greater than zero",
        });
      }

      updates.price = price;
    }

    if (updates.stock !== undefined) {
      const stock = Number(updates.stock);

      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a non-negative integer",
        });
      }

      updates.stock = stock;
    }

    if (updates.images !== undefined) {
      if (
        !Array.isArray(updates.images) ||
        !updates.images.every((image) => typeof image === "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Images must be an array of image URLs",
        });
      }
    }

    if (
      updates.status !== undefined &&
      !["active", "inactive"].includes(updates.status as string)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product status",
      });
    }

    if (typeof updates.name === "string") {
      updates.name = updates.name.trim();
    }

    if (typeof updates.description === "string") {
      updates.description = updates.description.trim();
    }

    if (typeof updates.category === "string") {
      updates.category = updates.category.trim();
    }

    // The business ID ensures users can only update their own products.
    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        business: req.user!.id,
      },
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or you do not own this product",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update product",
    });
  }
};

// DELETE PRODUCT (SOFT DELETE)
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    // We deactivate instead of permanently deleting.
    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        business: req.user!.id,
      },
      {
        status: "inactive",
      },
      {
        new: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or you do not own this product",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deactivated successfully",
      data: product,
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete product",
    });
  }
};
