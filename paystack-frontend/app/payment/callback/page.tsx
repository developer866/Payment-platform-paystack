
"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { verifyPayment } from "../../../services/payment.service";

type PaymentStatus = "loading" | "success" | "failed" | "pending";

export default function PaymentCallback() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [status, setStatus] = useState<PaymentStatus>("loading");
  const [message, setMessage] = useState("Verifying payment...");

  useEffect(() => {
    const reference = searchParams.get("reference");

    if (!reference) {
      setStatus("failed");
      setMessage("Payment reference not found.");
      return;
    }

    const verify = async () => {
      try {
        const response = await verifyPayment(reference);
        const paymentStatus = response.data.status;

        if (response.success && paymentStatus === "success") {
          setStatus("success");
          setMessage("Your payment was completed successfully.");
        } else if (paymentStatus === "pending") {
          setStatus("pending");
          setMessage("Your payment is still being processed.");
        } else {
          setStatus("failed");
          setMessage("We couldn't confirm your payment.");
        }
      } catch (error) {
        console.error("Payment verification error:", error);
        setStatus("pending");
        setMessage("We couldn't verify your payment. Please try again.");
      }
    };

    verify();
  }, [searchParams]);

  const isLoading = status === "loading";

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">

        <div className="text-5xl mb-4">
          {isLoading ? "⏳" :
            status === "success" ? "✅" :
            status === "pending" ? "⏳" : "❌"}
        </div>

        <h1 className="text-2xl font-bold mb-3">
          {isLoading ? "Verifying Payment" :
            status === "success" ? "Payment Successful" :
            status === "pending" ? "Payment Pending" : "Payment Failed"}
        </h1>

        <p className="text-gray-600 mb-6">{message}</p>

        {status === "success" && (
          <button
            onClick={() => router.push("/")}
            className="w-full bg-blue-600 text-white p-3 rounded-lg"
          >
            Back to Home
          </button>
        )}

        {status === "failed" && (
          <button
            onClick={() => router.push("/")}
            className="w-full bg-blue-600 text-white p-3 rounded-lg"
          >
            Try Again
          </button>
        )}

        {status === "pending" && (
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-yellow-500 text-white p-3 rounded-lg"
          >
            Check Again
          </button>
        )}

      </div>
    </main>
  );
}
