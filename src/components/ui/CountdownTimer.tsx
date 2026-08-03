"use client";

import { useState, useEffect } from "react";

interface CountdownTimerProps {
  targetDate: string; // ISO date string "YYYY-MM-DD"
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateTimeLeft(targetDate: string): TimeLeft {
  const target = new Date(targetDate).getTime();
  const now = Date.now();
  const diff = Math.max(0, target - now);

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diff % (1000 * 60)) / 1000),
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export default function CountdownTimer({ targetDate }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTimeLeft(calculateTimeLeft(targetDate));

    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetDate));
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  if (!mounted) {
    return (
      <div className="flex items-start gap-2 justify-center" aria-label="Countdown loading">
        {["--", "--", "--", "--"].map((val, i) => (
          <div key={i} className="countdown-unit">
            <span className="countdown-number">{val}</span>
            <span className="countdown-label">{["days", "hrs", "min", "sec"][i]}</span>
          </div>
        ))}
      </div>
    );
  }

  const isPast = timeLeft.days === 0 && timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0;

  if (isPast) {
    return (
      <p
        className="font-serif text-xl tracking-widest"
        style={{ color: "#fde68a", fontFamily: "var(--font-cormorant), serif" }}
      >
        The celebration is here! ✨
      </p>
    );
  }

  const units = [
    { value: timeLeft.days, label: "Days" },
    { value: timeLeft.hours, label: "Hrs" },
    { value: timeLeft.minutes, label: "Min" },
    { value: timeLeft.seconds, label: "Sec" },
  ];

  return (
    <div className="flex items-start gap-1 sm:gap-3 justify-center" aria-label="Countdown timer">
      {units.map((unit, idx) => (
        <div key={unit.label} className="flex items-start gap-1 sm:gap-3">
          {/* Unit pill */}
          <div
            className="countdown-unit rounded-xl px-3 py-3"
            style={{
              background: "rgba(255,255,255,0.07)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.14)",
              minWidth: "72px",
            }}
          >
            <span className="countdown-number">{pad(unit.value)}</span>
            <span className="countdown-label">{unit.label}</span>
          </div>
          {idx < units.length - 1 && (
            <span className="countdown-sep" aria-hidden="true">:</span>
          )}
        </div>
      ))}
    </div>
  );
}
