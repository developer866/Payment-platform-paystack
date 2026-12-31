"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price / 100);

export default function CartPage() {
  const {
    items,
    cartCount,
    subtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  // Group cart items by business.
  const groupedItems = items.reduce<
    Record<string, typeof items>
  >((groups, item) => {
    if (!groups[item.businessId]) {
      groups[item.businessId] = [];
    }

    groups[item.businessId].push(item);

    return groups;
  }, {});

  if (items.length === 0) {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 text-6xl">🛒</div>

        <h1 className="text-2xl font-bold text-gray-900">
          Your cart is empty
        </h1>

        <p className="mt-2 text-gray-500">
          Explore our marketplace and find something you love.
        </p>

        <Link
          href="/"
          className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Start shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Shopping Cart
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              {cartCount} item{cartCount !== 1 ? "s" : ""} in your cart
            </p>
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="text-sm font-medium text-red-600 hover:text-red-700"
          >
            Clear cart
          </button>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_350px]">

          {/* Cart products */}
          <div className="space-y-6">
            {Object.entries(groupedItems).map(
              ([businessId, businessItems]) => (
                <section
                  key={businessId}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                >
                  <div className="border-b border-gray-100 bg-gray-50 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">
                      {businessItems[0].businessName}
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                      {businessItems.length} product
                      {businessItems.length !== 1 ? "s" : ""}
                    </p>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {businessItems.map((item) => (
                      <div
                        key={item.productId}
                        className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                      >
                        {/* Product image */}
                        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-gray-400">
                              No image
                            </div>
                          )}
                        </div>

                        {/* Product information */}
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/products/${item.productId}`}
                            className="font-semibold text-gray-900 hover:text-blue-600"
                          >
                            {item.name}
                          </Link>

                          <p className="mt-2 text-sm text-gray-500">
                            {formatPrice(item.price)} each
                          </p>

                          <p className="mt-1 font-semibold text-gray-900">
                            {formatPrice(item.price * item.quantity)}
                          </p>
                        </div>

                        {/* Quantity controls */}
                        <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                          <div className="flex items-center overflow-hidden rounded-lg border">
                            <button
                              type="button"
                              disabled={item.quantity <= 1}
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.quantity - 1
                                )
                              }
                              className="px-3 py-2 disabled:opacity-30"
                            >
                              −
                            </button>

                            <span className="min-w-10 text-center text-sm">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              disabled={item.quantity >= item.stock}
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.quantity + 1
                                )
                              }
                              className="px-3 py-2 disabled:opacity-30"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId)}
                            className="text-sm text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )
            )}
          </div>

          {/* Order summary */}
          <aside className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-xl font-bold text-gray-900">
              Order Summary
            </h2>

            <div className="mt-6 space-y-4">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Total items</span>
                <span>{cartCount}</span>
              </div>

              <div className="flex justify-between text-sm text-gray-600">
                <span>Number of businesses</span>
                <span>{Object.keys(groupedItems).length}</span>
              </div>

              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <div className="flex justify-between font-bold text-gray-900">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Delivery fees will be calculated during checkout.
                </p>
              </div>
            </div>

            <Link
              href="/checkout"
              className="mt-7 block w-full rounded-lg bg-blue-600 px-6 py-3 text-center font-semibold text-white hover:bg-blue-700"
            >
              Proceed to checkout
            </Link>

            <Link
              href="/"
              className="mt-4 block text-center text-sm text-gray-500 hover:text-blue-600"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}