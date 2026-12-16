import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import API from "../api/api";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/authContext";

export default function PaymentSuccess() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (isLoading || !isAuthenticated || !sessionId) return;
    const controller = new AbortController();
    API.post("/payment/confirm", { courseId: id, sessionId }, { signal: controller.signal })
      .then(() => navigate("/dashboard", { replace: true }))
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.error || "Could not verify payment. Please retry verification.");
        }
      });
    return () => controller.abort();
  }, [id, sessionId, isLoading, isAuthenticated, navigate, retry]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-md px-5 pt-32 text-center">
        <h1 className="text-2xl font-semibold">Payment verification</h1>
        <p role="status" className="my-5">
          {!sessionId ? "Missing checkout reference." :
            !isLoading && !isAuthenticated ? "Sign in with the account used for checkout." :
              error || "Checking payment with Stripe…"}
        </p>
        {error && <button className="text-blue-700 underline" onClick={() => {
          setError("");
          setRetry(value => value + 1);
        }}>Retry verification</button>}
      </main>
    </div>
  );
}
