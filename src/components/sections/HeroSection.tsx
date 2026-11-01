"use client";

import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import CountdownTimer from "@/components/ui/CountdownTimer";
import GlassButton from "@/components/ui/GlassButton";
import { SITE_CONFIG } from "@/lib/constants";

/* Decorative floral SVG accent */
function FloralAccent({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Five petals */}
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse
          key={angle}
          cx="60"
          cy="38"
          rx="9"
          ry="22"
          fill="rgba(245, 158, 11, 0.35)"
          transform={`rotate(${angle} 60 60)`}
        />
      ))}
      <circle cx="60" cy="60" r="9" fill="rgba(245, 158, 11, 0.55)" />
    </svg>
  );
}

/* Thin leaf SVG */
function LeafAccent({ style }: { style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 60 120" fill="none" xmlns="http://www.w3.org/2000/svg" style={style} aria-hidden="true">
      <path
        d="M30 0 C55 30 55 70 30 120 C5 70 5 30 30 0Z"
        fill="rgba(74, 222, 128, 0.18)"
        stroke="rgba(74, 222, 128, 0.25)"
        strokeWidth="1"
      />
      <line x1="30" y1="10" x2="30" y2="110" stroke="rgba(74, 222, 128, 0.3)" strokeWidth="0.8" />
    </svg>
  );
}

export default function HeroSection() {
  return (
    <section
      id="hero"
      className="relative flex flex-col items-center justify-center text-center min-h-screen px-6"
      style={{ zIndex: 1 }}
    >
      {/* Decorative background blooms */}
      <FloralAccent
        style={{
          position: "absolute",
          top: "8%",
          left: "3%",
          width: "140px",
          opacity: 0.5,
          transform: "rotate(-20deg)",
        }}
      />
      <FloralAccent
        style={{
          position: "absolute",
          top: "12%",
          right: "4%",
          width: "100px",
          opacity: 0.4,
          transform: "rotate(15deg)",
        }}
      />
      <FloralAccent
        style={{
          position: "absolute",
          bottom: "18%",
          left: "6%",
          width: "80px",
          opacity: 0.35,
          transform: "rotate(30deg)",
        }}
      />
      <FloralAccent
        style={{
          position: "absolute",
          bottom: "22%",
          right: "5%",
          width: "110px",
          opacity: 0.45,
          transform: "rotate(-10deg)",
        }}
      />
      <LeafAccent
        style={{
          position: "absolute",
          top: "20%",
          left: "12%",
          height: "120px",
          opacity: 0.7,
          transform: "rotate(-40deg)",
        }}
      />
      <LeafAccent
        style={{
          position: "absolute",
          bottom: "25%",
          right: "10%",
          height: "100px",
          opacity: 0.6,
          transform: "rotate(50deg) scaleX(-1)",
        }}
      />

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center gap-6 max-w-3xl">

        {/* Eyebrow */}
        <motion.p
          className="text-xs tracking-[0.35em] uppercase"
          style={{ color: "rgba(253,230,138,0.65)", fontFamily: "var(--font-lato), sans-serif" }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          You are cordially invited to celebrate
        </motion.p>

        {/* Anniversary badge */}
        <motion.div
          className="px-5 py-2 rounded-full"
          style={{
            background: "rgba(245,158,11,0.15)",
            border: "1px solid rgba(245,158,11,0.35)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
          }}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.35 }}
        >
          <span
            className="text-sm tracking-[0.2em] uppercase"
            style={{
              fontFamily: "var(--font-cormorant), serif",
              fontWeight: 600,
              background: "linear-gradient(90deg, #fef08a 0%, #fbbf24 35%, #f59e0b 65%, #fcd34d 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              filter: "drop-shadow(0 0 10px rgba(251,191,36,0.55))",
            }}
          >
            {SITE_CONFIG.event.anniversary}
            {getOrdinalSuffix(SITE_CONFIG.event.anniversary)} Wedding Anniversary
          </span>
        </motion.div>

        {/* Couple Names — symmetric sunset: same cream at both ends; bright amber peaks on the S */}
        <motion.h1
          className="leading-[1.2] py-1"
          style={{
            fontFamily: "var(--font-great-vibes), cursive",
            fontSize: "clamp(4rem, 14vw, 9rem)",
            background:
              "linear-gradient(90deg, #fef3c7 0%, #fbbf24 8%, #f59e0b 22%, #ea580c 38%, #f59e0b 55%, #fbbf24 78%, #fef3c7 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            filter: "drop-shadow(0 2px 14px rgba(251,191,36,0.35))",
          }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {SITE_CONFIG.couple.name1} &amp; {SITE_CONFIG.couple.name2}
        </motion.h1>

        {/* Divider with small flower */}
        <motion.div
          className="flex items-center gap-4 w-full max-w-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.75 }}
        >
          <div style={{ flex: 1, height: "1px", background: "linear-gradient(to right, transparent, rgba(245,158,11,0.5))" }} />
          <svg width="20" height="20" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            {[0, 90, 180, 270].map((a) => (
              <ellipse key={a} cx="20" cy="11" rx="5" ry="11" fill="rgba(245,158,11,0.6)" transform={`rotate(${a} 20 20)`} />
            ))}
            <circle cx="20" cy="20" r="5" fill="rgba(245,158,11,0.8)" />
          </svg>
          <div style={{ flex: 1, height: "1px", background: "linear-gradient(to left, transparent, rgba(245,158,11,0.5))" }} />
        </motion.div>

        {/* Event date */}
        <motion.p
          style={{
            fontFamily: "var(--font-cormorant), serif",
            fontSize: "clamp(1.15rem, 3vw, 1.6rem)",
            color: "rgba(253,230,138,0.88)",
            fontWeight: 300,
            letterSpacing: "0.12em",
          }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9 }}
        >
          {SITE_CONFIG.event.displayDate}
        </motion.p>

        <motion.p
          className="text-xs tracking-widest uppercase"
          style={{ color: "rgba(253,230,138,0.55)", fontFamily: "var(--font-lato), sans-serif" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1.05 }}
        >
          {SITE_CONFIG.event.venue.shortName} &nbsp;·&nbsp; {SITE_CONFIG.event.venue.address}
        </motion.p>

        {/* Countdown */}
        <motion.div
          className="mt-4"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.2 }}
        >
          <p
            className="text-xs tracking-[0.25em] uppercase mb-4 text-center"
            style={{ color: "rgba(253,230,138,0.5)", fontFamily: "var(--font-lato), sans-serif" }}
          >
            Counting down to the moment
          </p>
          <CountdownTimer targetDate={SITE_CONFIG.event.date} />
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          className="flex flex-wrap gap-4 justify-center mt-2"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.4 }}
        >
          <GlassButton href="#details" variant="gold" size="lg">
            View Details
          </GlassButton>
          <GlassButton href="#registry" variant="white" size="lg">
            Gift Registry
          </GlassButton>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.a
        href="#journey"
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 scroll-indicator"
        aria-label="Scroll to Our Story"
        style={{ color: "rgba(253,230,138,0.5)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
      >
        <span className="text-xs tracking-widest uppercase" style={{ fontFamily: "var(--font-lato), sans-serif", fontSize: "0.65rem" }}>
          Scroll
        </span>
        <ChevronDown size={18} />
      </motion.a>
    </section>
  );
}

function getOrdinalSuffix(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
