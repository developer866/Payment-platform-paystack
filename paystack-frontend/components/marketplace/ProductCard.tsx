
import Link from "next/link";
import { Product } from "@/types/marketplace";

interface ProductCardProps {
  product: Product;
}

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price / 100);

export default function ProductCard({ product }: ProductCardProps) {
  const businessName =
    product.business?.businessName ||
    product.business?.name ||
    "Marketplace seller";

  return (
    <Link
      href={`/products/${product._id}`}
      className="group overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="aspect-square overflow-hidden bg-gray-100">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            No product image
          </div>
        )}
      </div>

      <div className="space-y-2 p-4">
        <p className="text-xs text-gray-500">{product.category}</p>

        <h3 className="line-clamp-2 font-semibold text-gray-900">
          {product.name}
        </h3>

        <p className="text-lg font-bold text-gray-900">
          {formatPrice(product.price)}
        </p>

        <p className="truncate text-xs text-gray-500">
          Sold by {businessName}
        </p>
      </div>
    </Link>
  );
}
