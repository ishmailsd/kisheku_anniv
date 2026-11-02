"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/*
 * /admin/login — hidden admin entry point (not linked anywhere on the site).
 * Middleware redirects here when /admin/* is visited without a session.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Login failed.");
        setLoading(false);
        return;
      }

      // Ushers land on door check-in only; couple admin gets the full panel.
      router.push(json.role === "usher" ? "/admin/check-in" : "/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="relative z-10 flex min-h-screen items-center justify-center px-4">
      <div className="glass-strong w-full max-w-sm rounded-3xl p-8">
        <h1 className="font-serif text-3xl text-amber-200 mb-1 text-center">Staff login</h1>
        <p className="text-center text-sm text-amber-100/50 mb-8">
          Sheku &amp; Kish — admin or usher check-in
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="form-label">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="form-label">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="form-error text-center">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="glass-btn w-full disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </div>
    </main>
  );
}
