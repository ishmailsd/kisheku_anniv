"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { SITE_CONFIG } from "@/lib/constants";
import { createPortal } from "react-dom";
import { isGuestPhotosPublic } from "@/lib/features";
import InviteTicketNavLink from "@/components/InviteTicketNavLink";

const NAV_LINKS = [
  { label: "Our Story", href: "#journey" },
  { label: "The Celebration", href: "#details" },
  { label: "Gallery", href: "#gallery" },
  { label: "RSVP", href: "#rsvp" },
  { label: "Registry", href: "#registry" },
  ...(isGuestPhotosPublic() ? [{ label: "Photos", href: "/guest-photos" }] : []),
];

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleLinkClick = () => setMenuOpen(false);

  const mobileMenu = menuOpen ? (
    <>
      {/* Backdrop */}
      <motion.div
        key="backdrop"
        className="fixed inset-0 z-[100]"
        style={{ background: "rgba(26, 5, 51, 0.7)", backdropFilter: "blur(4px)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setMenuOpen(false)}
      />

      {/* Mobile Menu Panel */}
      <motion.nav
        key="menu"
        className="fixed top-0 right-0 bottom-0 z-[101] w-72 flex flex-col"
        style={{
          background: "rgba(26, 5, 51, 0.65)",
          backdropFilter: "blur(28px)",
          WebkitBackdropFilter: "blur(28px)",
          borderLeft: "1px solid rgba(255,255,255,0.12)",
        }}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        {/* Close button */}
        <div className="flex justify-end p-6">
          <button
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            style={{ color: "rgba(253,230,138,0.7)" }}
            className="p-2 rounded-full transition-colors hover:bg-white/10"
          >
            <X size={22} />
          </button>
        </div>

        {/* Couple Name */}
        <div className="px-8 pb-6 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <p
            className="text-3xl"
            style={{ fontFamily: "var(--font-great-vibes), cursive", color: "#fde68a" }}
          >
            {SITE_CONFIG.couple.combinedName}
          </p>
          <p className="text-xs tracking-widest mt-1" style={{ color: "rgba(253,230,138,0.5)" }}>
            {SITE_CONFIG.event.displayDate}
          </p>
        </div>

        {/* Links */}
        <div className="flex flex-col gap-1 px-6 py-8">
          {NAV_LINKS.map((link, i) => (
            <motion.a
              key={link.href}
              href={link.href}
              onClick={handleLinkClick}
              className="px-4 py-3.5 rounded-xl text-base tracking-wide transition-all"
              style={{
                fontFamily: "var(--font-cormorant), serif",
                color: "rgba(253,230,138,0.85)",
                fontSize: "1.15rem",
              }}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i }}
              whileHover={{
                background: "rgba(245,158,11,0.12)",
                color: "#fde68a",
                x: 4,
              }}
            >
              {link.label}
            </motion.a>
          ))}
          <InviteTicketNavLink
            variant="mobile"
            onNavigate={handleLinkClick}
            className="px-4 py-3.5 rounded-xl text-base tracking-wide"
          />
        </div>

        {/* RSVP CTA */}
        <div className="px-6 mt-auto pb-10">
          <a
            href="#rsvp"
            onClick={handleLinkClick}
            className="block text-center py-3.5 rounded-full tracking-widest text-sm transition-all"
            style={{
              fontFamily: "var(--font-cormorant), serif",
              background: "rgba(245,158,11,0.18)",
              border: "1px solid rgba(245,158,11,0.45)",
              color: "#fde68a",
              backdropFilter: "blur(12px)",
            }}
          >
            RSVP Now
          </a>
        </div>
      </motion.nav>
    </>
  ) : null;

  return (
    <>
      {/* Desktop & Mobile Top Bar */}
      <motion.header
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 lg:px-12"
        style={{
          height: "72px",
          /* Soft dark wash when over the bright sunrise so pale links stay readable */
          background: scrolled
            ? "rgba(26, 5, 51, 0.55)"
            : "linear-gradient(to bottom, rgba(26, 5, 51, 0.55) 0%, rgba(26, 5, 51, 0.2) 70%, transparent 100%)",
          backdropFilter: scrolled ? "blur(20px) saturate(150%)" : "blur(8px)",
          WebkitBackdropFilter: scrolled ? "blur(20px) saturate(150%)" : "blur(8px)",
          borderBottom: scrolled ? "1px solid rgba(255,255,255,0.08)" : "none",
          transition: "background 0.4s ease, backdrop-filter 0.4s ease, border 0.4s ease",
        }}
      >
        {/* Logo / Couple Name */}
        <a
          href="#hero"
          style={{
            fontFamily: "var(--font-great-vibes), cursive",
            fontSize: "1.75rem",
            lineHeight: 1.3,
            background:
              "linear-gradient(90deg, #fef3c7 0%, #fbbf24 15%, #f59e0b 40%, #ea580c 55%, #f59e0b 75%, #fef3c7 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            filter: "drop-shadow(0 1px 8px rgba(0,0,0,0.45))",
          }}
          className="hover:opacity-90 transition-opacity"
        >
          {SITE_CONFIG.couple.combinedName}
        </a>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm tracking-widest transition-all duration-200 hover:opacity-100"
              style={{
                fontFamily: "var(--font-cormorant), serif",
                color: "#fde68a",
                fontSize: "0.95rem",
                letterSpacing: "0.1em",
                textShadow: "0 1px 6px rgba(0,0,0,0.55)",
              }}
              onMouseEnter={(e) => ((e.target as HTMLElement).style.color = "#fff7ed")}
              onMouseLeave={(e) => ((e.target as HTMLElement).style.color = "#fde68a")}
            >
              {link.label}
            </a>
          ))}
          <InviteTicketNavLink
            className="text-sm tracking-widest inline-flex items-center gap-1.5"
          />
          <a
            href="#rsvp"
            className="px-5 py-2 rounded-full text-sm tracking-widest transition-all duration-300"
            style={{
              fontFamily: "var(--font-cormorant), serif",
              background: "rgba(245,158,11,0.22)",
              border: "1px solid rgba(253,230,138,0.55)",
              color: "#fef3c7",
              backdropFilter: "blur(12px)",
              textShadow: "0 1px 4px rgba(0,0,0,0.4)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = "rgba(245,158,11,0.35)";
              (e.currentTarget as HTMLElement).style.borderColor = "rgba(253,230,138,0.8)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "rgba(245,158,11,0.22)";
              (e.currentTarget as HTMLElement).style.borderColor = "rgba(253,230,138,0.55)";
            }}
          >
            RSVP
          </a>
        </nav>

        {/* Mobile Hamburger */}
        <button
          className="md:hidden p-2 rounded-full transition-colors"
          style={{ color: "#fde68a", filter: "drop-shadow(0 1px 4px rgba(0,0,0,0.5))" }}
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
      </motion.header>

      {/* Mobile Menu Portal */}
      {mounted && createPortal(
        <AnimatePresence>{mobileMenu}</AnimatePresence>,
        document.body
      )}
    </>
  );
}
