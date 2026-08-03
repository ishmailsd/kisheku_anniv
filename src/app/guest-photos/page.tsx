import { Suspense } from "react";
import Link from "next/link";
import GuestPhotosClient from "./GuestPhotosClient";

export const metadata = {
  title: "Guest Photo Wall — Sheku & Kish",
  description: "Share photos and short videos from the celebration.",
};

export default function GuestPhotosPage() {
  return (
    <main className="relative z-10 min-h-screen">
      <div className="px-4 pt-6 text-center">
        <Link href="/" className="text-xs text-amber-100/40 hover:text-amber-100/70">
          ← Back to the invitation
        </Link>
      </div>
      <Suspense
        fallback={<p className="py-20 text-center text-sm text-amber-100/40">Loading photo wall…</p>}
      >
        <GuestPhotosClient />
      </Suspense>
    </main>
  );
}
