"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "strong" | "dark";
  /** Animate on scroll into view */
  animate?: boolean;
  delay?: number;
  rounded?: "md" | "lg" | "xl" | "2xl" | "3xl";
}

const variantClass: Record<string, string> = {
  default: "glass",
  strong: "glass-strong",
  dark: "glass-dark",
};

const roundedClass: Record<string, string> = {
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
};

export default function GlassCard({
  children,
  className,
  variant = "default",
  animate = true,
  delay = 0,
  rounded = "2xl",
}: GlassCardProps) {
  const baseClass = cn(
    variantClass[variant],
    roundedClass[rounded],
    className
  );

  if (!animate) {
    return <div className={baseClass}>{children}</div>;
  }

  return (
    <motion.div
      className={baseClass}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
