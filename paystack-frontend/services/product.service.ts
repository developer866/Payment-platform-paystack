
import api from "./api";
import { ProductResponse, Product } from "../types/marketplace";

export interface ProductFilters {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

export const getPublicProducts = async (
  filters: ProductFilters = {}
): Promise<ProductResponse> => {
  const response = await api.get("/public/products", {
    params: filters,
  });

  return response.data;
};

export const getPublicProductById = async (
  id: string
): Promise<{ success: boolean; data: Product }> => {
  const response = await api.get(`/public/products/${id}`);

  return response.data;
};
