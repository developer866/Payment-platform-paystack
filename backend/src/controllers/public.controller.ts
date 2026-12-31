
import { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/product";
import User from "../models/user";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidId = (id: string) =>
  mongoose.Types.ObjectId.isValid(id);

// GET PUBLIC PRODUCT CATALOGUE
export const getPublicProducts = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {
      status: "active",
    };

    // Search by product name or description.
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const searchRegex = new RegExp(
        escapeRegex(req.query.search.trim()),
        "i"
      );

      filter.$or = [
        { name: searchRegex },
        { description: searchRegex },
      ];
    }

    // Filter by category.
    if (
      typeof req.query.category === "string" &&
      req.query.category.trim()
    ) {
      filter.category = new RegExp(
        `^${escapeRegex(req.query.category.trim())}$`,
        "i"
      );
    }

    // Price filters are in kobo.
    const minPrice =
      req.query.minPrice !== undefined
        ? Number(req.query.minPrice)
        : undefined;

    const maxPrice =
      req.query.maxPrice !== undefined
        ? Number(req.query.maxPrice)
        : undefined;

    if (
      (minPrice !== undefined &&
        (!Number.isSafeInteger(minPrice) || minPrice < 0)) ||
      (maxPrice !== undefined &&
        (!Number.isSafeInteger(maxPrice) || maxPrice < 0))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price filter",
      });
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price cannot exceed maximum price",
      });
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    // Only approved businesses can have public products.
    const approvedBusinesses = await User.find({
      role: "business",
      status: "approved",
    }).select("_id");

    const approvedBusinessIds = approvedBusinesses.map(
      (business) => business._id
    );

    filter.business = { $in: approvedBusinessIds };

    // Sorting options.
    let sort: Record<string, 1 | -1> = { createdAt: -1 };

    const sortOption = req.query.sort;

    if (sortOption === "price_asc") {
      sort = { price: 1 };
    } else if (sortOption === "price_desc") {
      sort = { price: -1 };
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .select("-__v")
        .populate({
          path: "business",
          select: "name businessName",
        })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Products retrieved successfully",
      data: products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Public products error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve products",
    });
  }
};

// GET SINGLE PUBLIC PRODUCT
export const getPublicProductById = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: id,
      status: "active",
    })
      .populate({
        path: "business",
        match: {
          role: "business",
          status: "approved",
        },
        select: "name businessName",
      })
      .lean();

    // A missing populated business also means the product isn't public.
    if (!product || !product.business) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product retrieved successfully",
      data: product,
    });
  } catch (error) {
    console.error("Public product detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve product",
    });
  }
};

// GET PUBLIC BUSINESS DIRECTORY
export const getPublicBusinesses = async (
  req: Request,
  res: Response
) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {
      role: "business",
      status: "approved",
    };

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const searchRegex = new RegExp(
        escapeRegex(req.query.search.trim()),
        "i"
      );

      filter.$or = [
        { businessName: searchRegex },
        { name: searchRegex },
      ];
    }

    const [businesses, total] = await Promise.all([
      User.find(filter)
        .select("name businessName createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Businesses retrieved successfully",
      data: businesses,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Public businesses error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve businesses",
    });
  }
};

// GET SINGLE PUBLIC BUSINESS
export const getPublicBusinessById = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    const business = await User.findOne({
      _id: id,
      role: "business",
      status: "approved",
    })
      .select("name businessName createdAt")
      .lean();

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Business retrieved successfully",
      data: business,
    });
  } catch (error) {
    console.error("Public business detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve business",
    });
  }
};

// GET PRODUCTS FROM ONE PUBLIC BUSINESS
export const getPublicBusinessProducts = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid business ID",
      });
    }

    const business = await User.findOne({
      _id: id,
      role: "business",
      status: "approved",
    }).select("_id");

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = {
      business: business._id,
      status: "active",
    };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Business products retrieved successfully",
      data: products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Business products error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve business products",
    });
  }
};
