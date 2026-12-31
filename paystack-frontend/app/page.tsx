
"use client";

import { useState } from "react";
import { initializePayment } from "../services/payment.service";

export default function Home() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePayment = async () => {
    try {
      setLoading(true);
      setError("");

      // Initialize payment through our backend
      const response = await initializePayment(email);

      // Redirect customer to Paystack checkout
      window.location.href = response.data.authorizationUrl;

    } catch (error) {
      console.error("Payment initialization failed:", error);
      setError("Unable to initialize payment. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow">
        <h1 className="text-2xl font-bold mb-2">
          Make a Payment
        </h1>

        <p className="text-gray-500 mb-6">
          Enter your email to continue to checkout.
        </p>

        <label className="block text-sm font-medium mb-2">
          Email Address
        </label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="customer@example.com"
          className="w-full border rounded-lg p-3 mb-4"
        />

        {error && (
          <p className="text-red-500 text-sm mb-4">
            {error}
          </p>
        )}

        <button
          onClick={handlePayment}
          disabled={loading || !email}
          className="w-full bg-blue-600 text-white p-3 rounded-lg disabled:opacity-50"
        >
          {loading ? "Processing..." : "Pay ₦5,000"}
        </button>
      </div>
    </main>
  );
}
