"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Camera } from "lucide-react";
import { isGuestPhotosPublic } from "@/lib/features";

export default function GuestPhotoTeaser() {
  if (!isGuestPhotosPublic()) return null;

  return (
    <section id="photo-wall" className="section-wrapper" style={{ zIndex: 1 }}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7 }}
        className="glass mx-auto max-w-2xl rounded-3xl px-8 py-12 text-center"
      >
        <Camera className="mx-auto mb-4 text-amber-300/80" size={28} aria-hidden />
        <p className="mb-2 text-xs uppercase tracking-[0.3em] text-amber-300/70">During the celebration</p>
        <h2 className="font-script text-4xl text-amber-200 md:text-5xl">Guest Photo Wall</h2>
        <p className="mx-auto mt-4 max-w-md text-sm text-amber-100/60">
          Scan the QR on your table — or tap below — to share photos and short clips. No sign-up needed.
        </p>
        <Link href="/guest-photos" className="glass-btn mt-8 inline-flex">
          Open photo wall
        </Link>
      </motion.div>
    </section>
  );
}
