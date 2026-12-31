
"use client";

import { useEffect, useState } from "react";
import ProductCard from "@/components/marketplace/ProductCard";
import { getPublicProducts } from "@/services/product.service";
import { Product, Pagination } from "@/types/marketplace";

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPublicProducts({
          search: appliedSearch || undefined,
          page,
          limit: 12,
        });

        if (!isActive) return;

        setProducts(response.data);
        setPagination(response.pagination);
      } catch (err) {
        if (!isActive) return;

        console.error("Marketplace error:", err);
        setError("Unable to load products. Please try again.");
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      isActive = false;
    };
  }, [appliedSearch, page]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero section */}
      <section className="bg-gray-900 px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-medium uppercase tracking-widest text-blue-300">
            Your marketplace
          </p>

          <h1 className="max-w-2xl text-4xl font-bold leading-tight md:text-6xl">
            Discover products from businesses you love.
          </h1>

          <p className="mt-5 max-w-xl text-gray-300">
            Explore products, discover new businesses and shop
            everything you need in one place.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-8 flex max-w-2xl gap-2"
          >
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for products..."
              className="min-w-0 flex-1 rounded-lg bg-white px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-400"
            />

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Products section */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {appliedSearch
                ? `Search results for "${appliedSearch}"`
                : "Explore products"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Discover products from our approved businesses.
            </p>
          </div>

          {pagination && (
            <p className="text-sm text-gray-500">
              {pagination.total} products available
            </p>
          )}
        </div>

        {loading && (
          <div className="py-20 text-center text-gray-500">
            Loading marketplace products...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg bg-red-50 p-6 text-center text-red-700">
            {error}
            <button
              onClick={() => setPage((current) => current)}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="rounded-xl bg-white py-20 text-center">
            <h3 className="text-lg font-semibold text-gray-800">
              No products found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another search term.
            </p>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && pagination && pagination.totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-4">
            <button
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border px-5 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border px-5 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
