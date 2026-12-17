import { ArrowRight, CirclePlay } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/authContext";

const previews = [
  {
    title: "React",
    clip: "react-intro",
    question: "How do you reuse a product card?",
  },
  {
    title: "Python",
    clip: "python",
    question: "Which items does a slice keep?",
  },
  {
    title: "SQL",
    clip: "joins",
    question: "What happens to rows without a match?",
  },
];

export default function Hero() {
  const { user } = useAuth();
  const [demo, setDemo] = useState(previews[0]);
  return (
    <section className="relative isolate overflow-hidden bg-[#111838] text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_20%,#4942a8,transparent_65%)]" />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-12 md:py-20 lg:grid-cols-2">
        <div className="enter-panel">
          <p className="mb-5 flex items-center gap-2 font-semibold text-teal-200">
            <CirclePlay size={19} />{" "}
            {user ? "Welcome back, " + user.name : "Interactive lessons"}
          </p>
          <h1
            data-testid="hero-title"
            className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl"
          >
            Learn a concept.
            <br />
            <span className="text-teal-200">Try it yourself.</span>
          </h1>
          <p
            data-testid="hero-description"
            className="my-6 max-w-md text-lg leading-relaxed text-indigo-100"
          >
            Watch a short lesson, explain it to your tutor, then test your
            understanding with a practical question.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            {user && (
              <Link
                to="/dashboard"
                className="rounded-xl bg-teal-200 px-5 py-3 font-bold text-indigo-950 hover:bg-teal-100"
              >
                Continue learning
              </Link>
            )}
            <Link
              data-testid="hero-cta-explore"
              to="/courses"
              className="group flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-indigo-950"
            >
              Explore courses{" "}
              <ArrowRight
                className="transition group-hover:translate-x-1"
                size={19}
              />
            </Link>
          </div>
        </div>
        <div className="min-w-0 rounded-3xl border border-white/20 bg-white/10 p-4 shadow-2xl sm:p-6">
          <div className="mb-4 flex flex-wrap gap-2">
            {previews.map((item) => (
              <button
                key={item.clip}
                onClick={() => setDemo(item)}
                aria-pressed={item === demo}
                className="rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-white/20 aria-pressed:bg-teal-200 aria-pressed:text-indigo-950"
              >
                {item.title}
              </button>
            ))}
          </div>
          <video
            key={demo.clip}
            controls
            playsInline
            preload="metadata"
            aria-label={demo.title + " demo"}
            className="enter-panel aspect-video w-full rounded-xl bg-indigo-950"
            src={"/lessons/" + demo.clip + ".mp4"}
          />
          <p className="mt-4 font-medium" aria-live="polite">
            {demo.question}
          </p>
        </div>
      </div>
    </section>
  );
}
