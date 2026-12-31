"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { getPublicProductById } from "@/services/product.service";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/types/marketplace";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price / 100);

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;

  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPublicProductById(productId);

        if (isActive) {
          setProduct(response.data);
        }
      } catch (err) {
        console.error("Product details error:", err);

        if (isActive) {
          setError("Unable to retrieve this product. It may no longer be available.");
        }
      } finally {
        if (isActive) setLoading(false);
      }
    };

    fetchProduct();

    return () => {
      isActive = false;
    };
  }, [productId]);

  const handleAddToCart = () => {
    if (!product || product.stock < 1) return;

    const businessName =
      product.business?.businessName ||
      product.business?.name ||
      "Marketplace seller";

    const added = addToCart({
      productId: product._id,
      name: product.name,
      price: product.price,
      image: product.images?.[0] || "",
      businessId: product.business._id,
      businessName,
      quantity,
      stock: product.stock,
    });

    if (added) {
      setMessage("Product added to your cart successfully.");
    } else {
      setMessage("You have reached the available stock for this product.");
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading product details...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
        <p className="text-red-600">{error || "Product not found."}</p>
        <Link href="/" className="font-semibold text-blue-600">
          Return to marketplace
        </Link>
      </main>
    );
  }

  const businessName =
    product.business?.businessName ||
    product.business?.name ||
    "Marketplace seller";

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-8 inline-block text-sm text-gray-500 hover:text-blue-600">
          ← Back to marketplace
        </Link>

        <div className="grid gap-10 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
          {/* Product image */}
          <div className="flex min-h-[350px] items-center justify-center overflow-hidden rounded-xl bg-gray-100">
            {product.images?.[0] ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="h-full max-h-[500px] w-full object-contain"
              />
            ) : (
              <p className="text-gray-400">No product image available</p>
            )}
          </div>

          {/* Product information */}
          <div className="flex flex-col">
            <p className="text-sm font-medium uppercase tracking-wide text-blue-600">
              {product.category}
            </p>

            <h1 className="mt-3 text-3xl font-bold text-gray-900">
              {product.name}
            </h1>

            <p className="mt-4 text-2xl font-bold text-gray-900">
              {formatPrice(product.price)}
            </p>

            <div className="mt-6 border-y border-gray-100 py-5">
              <h2 className="font-semibold text-gray-900">Description</h2>
              <p className="mt-2 whitespace-pre-line leading-7 text-gray-600">
                {product.description}
              </p>
            </div>

            <div className="mt-5">
              <p className="text-sm text-gray-500">Sold by</p>
              <p className="mt-1 font-semibold text-gray-900">
                {businessName}
              </p>
            </div>

            <div className="mt-5">
              <p className="text-sm text-gray-500">Availability</p>
              <p className={`mt-1 font-medium ${
                product.stock > 0 ? "text-green-600" : "text-red-600"
              }`}>
                {product.stock > 0
                  ? `${product.stock} available`
                  : "Out of stock"}
              </p>
            </div>

            {/* Quantity selector */}
            {product.stock > 0 && (
              <div className="mt-6">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Quantity
                </label>

                <div className="flex w-fit items-center overflow-hidden rounded-lg border">
                  <button
                    type="button"
                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                    disabled={quantity <= 1}
                    className="px-4 py-2 text-lg disabled:opacity-30"
                  >
                    −
                  </button>

                  <span className="min-w-12 text-center">{quantity}</span>

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) => Math.min(product.stock, current + 1))
                    }
                    disabled={quantity >= product.stock}
                    className="px-4 py-2 text-lg disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock < 1}
              className="mt-7 w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              {product.stock > 0 ? "Add to cart" : "Out of stock"}
            </button>

            {message && (
              <p className="mt-3 text-sm text-green-700">{message}</p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}