"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassButtonProps {
  children: React.ReactNode;
  className?: string;
  variant?: "gold" | "white" | "outline";
  size?: "sm" | "md" | "lg";
  href?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
}

const sizeClass = {
  sm: "px-5 py-2.5 text-sm",
  md: "px-8 py-3.5 text-base",
  lg: "px-10 py-4 text-lg",
};

/* Base styles per variant — CSS transitions handle the hover color changes */
const variantStyle: Record<string, React.CSSProperties> = {
  gold: {
    background: "rgba(245, 158, 11, 0.18)",
    border: "1px solid rgba(245, 158, 11, 0.45)",
    color: "#fde68a",
  },
  white: {
    background: "rgba(255, 255, 255, 0.1)",
    border: "1px solid rgba(255, 255, 255, 0.28)",
    color: "#fff8e7",
  },
  outline: {
    background: "transparent",
    border: "1px solid rgba(253, 230, 138, 0.35)",
    color: "#fde68a",
  },
};

export default function GlassButton({
  children,
  className,
  variant = "gold",
  size = "md",
  href,
  type = "button",
  disabled,
  loading,
  onClick,
}: GlassButtonProps) {
  const baseClass = cn(
    "inline-flex items-center justify-center gap-2 rounded-full tracking-widest cursor-pointer select-none",
    "transition-[background,border-color,box-shadow,opacity] duration-300",
    sizeClass[size],
    disabled || loading ? "opacity-50 cursor-not-allowed pointer-events-none" : "",
    className
  );

  const sharedStyle: React.CSSProperties = {
    ...variantStyle[variant],
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    fontFamily: "var(--font-cormorant), Georgia, serif",
    boxShadow:
      variant === "gold"
        ? "0 4px 20px rgba(245,158,11,0.18), inset 0 1px 0 rgba(255,255,255,0.12)"
        : "0 4px 20px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.12)",
  };

  const content = loading ? (
    <>
      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      Sending...
    </>
  ) : (
    children
  );

  if (href) {
    return (
      <motion.a
        href={href}
        className={baseClass}
        style={sharedStyle}
        whileHover={{ y: -2 }}
        whileTap={{ y: 0, scale: 0.98 }}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      >
        {content}
      </motion.a>
    );
  }

  return (
    <motion.button
      type={type}
      className={baseClass}
      style={sharedStyle}
      whileHover={!disabled && !loading ? { y: -2 } : undefined}
      whileTap={!disabled && !loading ? { y: 0, scale: 0.98 } : undefined}
      disabled={disabled || loading}
      onClick={onClick}
    >
      {content}
    </motion.button>
  );
}
