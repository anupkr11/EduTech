import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import API from "../api/api";
import { useAuth } from "../context/authContext";

export default function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();
  const [course, setCourse] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([API.get("/courses/" + id, options), API.get("/progress/my", options)])
      .then(([details, progress]) => {
        if (progress.data.some(p => p.courseId?._id === id)) {
          navigate("/dashboard", { replace: true });
        } else {
          setCourse(details.data);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.response?.status === 401 ? "Please sign in again." : "Could not load checkout. Refresh to retry.");
        }
      });
    return () => controller.abort();
  }, [id, isAuthenticated, isLoading, navigate]);

  async function handlePayment() {
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post("/payment/create-checkout-session", {
        courseId: id, origin: window.location.origin,
      });
      window.location.assign(data.url);
    } catch (err) {
      if (err.response?.status === 409) return navigate("/dashboard", { replace: true });
      setError(err.response?.data?.error || "Could not start checkout. Please retry.");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <main className="flex justify-center px-4 pt-28">
        <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow">
          <h1 className="mb-4 text-2xl font-bold">Test checkout</h1>
          {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
          {!isLoading && !isAuthenticated ? <p>Sign in to continue.</p> :
            course?._id === id ? (
              <>
                <p className="font-medium">{course.title}</p>
                <p className="my-4 text-gray-600">Use a Stripe test card. No real payment will be taken.</p>
                <button disabled={busy} onClick={handlePayment}
                  className="w-full rounded-lg bg-green-700 py-3 font-semibold text-white disabled:opacity-60">
                  {busy ? "Opening Stripe…" : "Pay ₹" + course.price + " in test mode"}
                </button>
              </>
            ) : !error && <p>Loading checkout…</p>}
        </div>
      </main>
    </div>
  );
}
