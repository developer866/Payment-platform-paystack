
export interface MarketplaceBusiness {
  _id: string;
  name: string;
  businessName?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  images: string[];
  category: string;
  stock: number;
  business: MarketplaceBusiness;
  status: "draft" | "active" | "archived";
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductResponse {
  success: boolean;
  message: string;
  data: Product[];
  pagination: Pagination;
}
