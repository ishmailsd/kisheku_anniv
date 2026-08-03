"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface Petal {
  id: number;
  x: number;        // starting left %
  delay: number;    // animation delay seconds
  duration: number; // float duration seconds
  size: number;     // scale factor
  shape: number;    // which petal shape (0–4)
  swayAmp: number;  // horizontal sway amplitude px
  color: string;
}

const PETAL_COLORS = [
  "rgba(245, 158, 11, 0.6)",  // amber
  "rgba(251, 191, 36, 0.55)", // golden
  "rgba(253, 230, 138, 0.5)", // lemon
  "rgba(252, 165, 165, 0.45)",// peach-rose
  "rgba(254, 215, 170, 0.5)", // peach
  "rgba(196, 65, 12, 0.4)",   // fire-orange
  "rgba(159, 18, 57, 0.35)",  // crimson
  "rgba(192, 132, 252, 0.4)", // soft purple
];

/* SVG petal path shapes */
const PETAL_PATHS = [
  /* Elongated leaf */
  "M0,-12 C4,-6 4,0 0,12 C-4,0 -4,-6 0,-12Z",
  /* Round petal */
  "M0,-10 C8,-8 8,2 0,12 C-8,2 -8,-8 0,-10Z",
  /* Cherry blossom petal */
  "M0,-8 Q6,-4 6,4 Q6,10 0,12 Q-6,10 -6,4 Q-6,-4 0,-8Z",
  /* Thin spiky petal */
  "M0,-14 C2,-4 1,4 0,14 C-1,4 -2,-4 0,-14Z",
  /* Wide round petal */
  "M0,-8 C10,-6 12,2 8,10 Q0,16 -8,10 C-12,2 -10,-6 0,-8Z",
];

function generatePetals(count: number): Petal[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 18,
    duration: 14 + Math.random() * 12,
    size: 0.5 + Math.random() * 1.2,
    shape: Math.floor(Math.random() * PETAL_PATHS.length),
    swayAmp: 30 + Math.random() * 60,
    color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
  }));
}

export default function FloatingPetals({ count = 22 }: { count?: number }) {
  const [petals, setPetals] = useState<Petal[]>([]);

  useEffect(() => {
    setPetals(generatePetals(count));
  }, [count]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {petals.map((petal) => (
        <motion.div
          key={petal.id}
          style={{
            position: "absolute",
            left: `${petal.x}%`,
            bottom: "-40px",
            willChange: "transform",
          }}
          animate={{
            y: [0, -(window?.innerHeight ?? 900) - 100],
            x: [0, petal.swayAmp, -petal.swayAmp * 0.6, petal.swayAmp * 0.3, 0],
            rotate: [0, 180, 360, 540, 720],
            opacity: [0, 0.75, 0.65, 0.4, 0],
            scale: [petal.size, petal.size * 0.9, petal.size * 0.7, petal.size * 0.5],
          }}
          transition={{
            duration: petal.duration,
            delay: petal.delay,
            repeat: Infinity,
            repeatDelay: Math.random() * 6,
            ease: "linear",
          }}
        >
          <svg
            width={24 * petal.size}
            height={28 * petal.size}
            viewBox="-16 -16 32 32"
            fill={petal.color}
            style={{ filter: "blur(0.3px)" }}
          >
            <path d={PETAL_PATHS[petal.shape]} />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}
