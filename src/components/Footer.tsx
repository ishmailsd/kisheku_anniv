"use client";

import { motion } from "framer-motion";
/* Custom Instagram icon — lucide-react v1 exports it differently */
function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}
import { SITE_CONFIG } from "@/lib/constants";

function LargeFlorals() {
  return (
    <svg
      viewBox="0 0 300 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", maxWidth: "340px", opacity: 0.18 }}
      aria-hidden="true"
    >
      {/* Left large bloom */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={`l${a}`} cx="60" cy="100" rx="12" ry="35" fill="#f59e0b" transform={`rotate(${a} 60 100)`} />
      ))}
      <circle cx="60" cy="100" r="14" fill="#fbbf24" />

      {/* Center small bloom */}
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={`c${a}`} cx="150" cy="100" rx="7" ry="22" fill="#f59e0b" transform={`rotate(${a} 150 100)`} />
      ))}
      <circle cx="150" cy="100" r="9" fill="#fde68a" />

      {/* Right large bloom */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={`r${a}`} cx="240" cy="100" rx="10" ry="30" fill="#ea580c" transform={`rotate(${a} 240 100)`} />
      ))}
      <circle cx="240" cy="100" r="12" fill="#f59e0b" />

      {/* Stems / vines */}
      <path d="M60 135 Q80 160 100 145 Q130 130 150 122" stroke="#4ade80" strokeWidth="1.5" fill="none" opacity="0.6" />
      <path d="M240 135 Q220 155 200 148 Q170 135 150 122" stroke="#4ade80" strokeWidth="1.5" fill="none" opacity="0.6" />

      {/* Leaves */}
      <ellipse cx="100" cy="147" rx="8" ry="16" fill="#4ade80" transform="rotate(-30 100 147)" opacity="0.4" />
      <ellipse cx="200" cy="148" rx="8" ry="16" fill="#4ade80" transform="rotate(30 200 148)" opacity="0.4" />
    </svg>
  );
}

export default function Footer() {
  const navLinks = [
    { label: "Our Story", href: "#journey" },
    { label: "The Celebration", href: "#details" },
    { label: "Gallery", href: "#gallery" },
    { label: "RSVP", href: "#rsvp" },
    { label: "Registry", href: "#registry" },
  ];

  return (
    <footer
      className="relative z-10 text-center"
      style={{
        background: "rgba(26,5,51,0.55)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderTop: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* Floral decoration top */}
      <div className="flex justify-center pt-12 pb-4">
        <LargeFlorals />
      </div>

      <motion.div
        className="px-6 pb-12 flex flex-col items-center gap-8"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9 }}
      >
        {/* Names */}
        <div className="flex flex-col items-center gap-1">
          <h2
            style={{
              fontFamily: "var(--font-great-vibes), cursive",
              fontSize: "clamp(3rem, 8vw, 5rem)",
              background: "linear-gradient(90deg, #fef3c7 0%, #fbbf24 12%, #f59e0b 30%, #ea580c 50%, #f59e0b 70%, #fbbf24 88%, #fef3c7 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              lineHeight: 1.1,
            }}
          >
            {SITE_CONFIG.couple.combinedName}
          </h2>
          <p
            className="tracking-[0.25em] text-xs uppercase"
            style={{ color: "rgba(253,230,138,0.45)", fontFamily: "var(--font-lato), sans-serif" }}
          >
            {SITE_CONFIG.event.displayDate}
          </p>
        </div>

        {/* Gold divider */}
        <div
          style={{
            width: "80px",
            height: "1px",
            background: "linear-gradient(to right, transparent, rgba(245,158,11,0.5), transparent)",
          }}
        />

        {/* Heartfelt quote */}
        <blockquote
          className="max-w-md mx-auto"
          style={{
            fontFamily: "var(--font-cormorant), serif",
            fontSize: "1.15rem",
            fontStyle: "italic",
            color: "rgba(253,230,138,0.6)",
            lineHeight: 1.8,
          }}
        >
          &ldquo;Grow old along with me — the best is yet to be.&rdquo;
          <footer
            className="mt-1 text-xs tracking-widest not-italic"
            style={{ color: "rgba(253,230,138,0.35)", fontFamily: "var(--font-lato), sans-serif" }}
          >
            — Robert Browning
          </footer>
        </blockquote>

        {/* Hashtags — Shekish preferred, ShekuKish also welcome */}
        <p
          style={{
            fontFamily: "var(--font-cormorant), serif",
            fontSize: "1.25rem",
            color: "rgba(245,158,11,0.6)",
            letterSpacing: "0.05em",
          }}
        >
          {SITE_CONFIG.couple.hashtags.join("  ·  ")}
        </p>

        {/* Nav Links */}
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-xs tracking-widest uppercase transition-colors"
              style={{ color: "rgba(253,230,138,0.4)", fontFamily: "var(--font-lato), sans-serif" }}
              onMouseEnter={(e) => ((e.target as HTMLElement).style.color = "rgba(253,230,138,0.8)")}
              onMouseLeave={(e) => ((e.target as HTMLElement).style.color = "rgba(253,230,138,0.4)")}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Social (if configured) */}
        {SITE_CONFIG.social.instagram !== "#" && (
          <a
            href={SITE_CONFIG.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 transition-opacity hover:opacity-80"
            style={{ color: "rgba(253,230,138,0.45)" }}
          >
            <InstagramIcon size={16} />
            <span className="text-xs tracking-widest uppercase" style={{ fontFamily: "var(--font-lato), sans-serif" }}>
              Follow Our Story
            </span>
          </a>
        )}

        {/* Bottom credit */}
        <p
          className="max-w-md text-center text-xs leading-relaxed"
          style={{ color: "rgba(253,230,138,0.28)", fontFamily: "var(--font-lato), sans-serif" }}
        >
          Made with love &hearts; {new Date().getFullYear()} {SITE_CONFIG.couple.combinedName}
          <br />
          <span style={{ color: "rgba(253,230,138,0.22)" }}>
            by{" "}
            <a
              href="https://www.360softcorp.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-amber-500/25 underline-offset-2 transition-colors hover:text-amber-200/60"
            >
              360 Softcorp SL Ltd
            </a>
            {" · "}
            <a
              href="https://www.nurabazary.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-amber-500/25 underline-offset-2 transition-colors hover:text-amber-200/60"
            >
              Nura Bazary
            </a>
          </span>
        </p>
      </motion.div>
    </footer>
  );
}
