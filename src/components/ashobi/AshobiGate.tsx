"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { KeyRound } from "lucide-react";

/*
 * Ashobi code entry gate. On success the API sets the ashobi_session cookie
 * (72h) and router.refresh() re-renders the server page, which then shows
 * the gallery.
 */
export default function AshobiGate() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/ashobi/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Verification failed.");
        setLoading(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="glass-strong w-full max-w-md rounded-3xl p-8 text-center"
      >
        <span className="mx-auto mb-4 inline-flex rounded-full bg-amber-500/15 p-4 text-amber-300">
          <KeyRound size={26} />
        </span>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-300/70 mb-2">Private Celebration</p>
        <h1 className="font-script text-5xl text-amber-200 mb-3">Ashobi</h1>
        <p className="mb-8 text-sm leading-relaxed text-amber-100/60">
          Henna Night &amp; the Ashobi Dance are for our closest circle.
          Enter the code the couple shared with you.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            className="form-input text-center font-mono tracking-[0.25em] uppercase"
            placeholder="ASHOBI-XXXX"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
          />
          {error && <p className="form-error text-center">{error}</p>}
          <button type="submit" disabled={loading} className="glass-btn w-full disabled:opacity-50">
            {loading ? "Checking…" : "Enter"}
          </button>
        </form>

        <Link href="/" className="mt-6 inline-block text-xs text-amber-100/40 hover:text-amber-100/70">
          ← Back to the invitation
        </Link>
      </motion.div>
    </div>
  );
}
