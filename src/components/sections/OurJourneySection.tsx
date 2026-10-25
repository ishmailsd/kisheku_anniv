"use client";

import { motion } from "framer-motion";
import { JOURNEY_MILESTONES } from "@/lib/constants";

/* Tiny bloom SVG for timeline node */
function TimelineBloom() {
  return (
    <svg width="32" height="32" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="20" cy="9" rx="4.5" ry="10" fill="rgba(245,158,11,0.55)" transform={`rotate(${a} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="7" fill="rgba(245,158,11,0.9)" />
      <circle cx="20" cy="20" r="4" fill="#fde68a" />
    </svg>
  );
}

export default function OurJourneySection() {
  return (
    <section id="journey" className="section-wrapper" style={{ zIndex: 1 }}>
      <div className="max-w-5xl mx-auto">
        {/* Heading */}
        <motion.div
          className="section-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <p className="eyebrow">A love story in chapters</p>
          <h2>Our Journey</h2>
          <div className="gold-divider" />
          <p
            className="mt-4 max-w-xl mx-auto text-base leading-relaxed"
            style={{ color: "rgba(253,230,138,0.65)", fontFamily: "var(--font-cormorant), serif", fontSize: "1.15rem" }}
          >
            Every great love story has moments that define it. Here are ours.
          </p>
        </motion.div>

        {/* Timeline */}
        <div className="relative">
          {/* Vertical center line (desktop) */}
          <div
            className="hidden md:block"
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              bottom: 0,
              width: "1px",
              background: "linear-gradient(to bottom, transparent, rgba(245,158,11,0.4) 10%, rgba(245,158,11,0.4) 90%, transparent)",
              transform: "translateX(-50%)",
            }}
            aria-hidden="true"
          />

          <div className="flex flex-col gap-12 md:gap-8">
            {JOURNEY_MILESTONES.map((milestone, index) => {
              const isLeft = index % 2 === 0;

              return (
                <motion.div
                  key={index}
                  className="relative grid grid-cols-1 items-center gap-6 md:grid-cols-2 md:gap-0"
                  initial={{ opacity: 0, x: isLeft ? -30 : 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.75, delay: 0.1 * index, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Card — mobile: always first; desktop: left or right half */}
                  <div
                    className={
                      isLeft
                        ? "order-1 md:col-start-1 md:pr-10 md:text-right"
                        : "order-1 md:col-start-2 md:pl-10 md:text-left"
                    }
                  >
                    <div
                      className="rounded-2xl p-6"
                      style={{
                        background: "rgba(255,255,255,0.07)",
                        backdropFilter: "blur(16px)",
                        WebkitBackdropFilter: "blur(16px)",
                        border: "1px solid rgba(255,255,255,0.13)",
                        boxShadow: "0 8px 32px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.18)",
                      }}
                    >
                      <div className={`flex items-center gap-3 mb-3 ${isLeft ? "md:justify-end" : "md:justify-start"}`}>
                        <span
                          className="inline-block px-4 py-1 rounded-full text-xs tracking-widest shrink-0"
                          style={{
                            background: "rgba(245,158,11,0.15)",
                            border: "1px solid rgba(245,158,11,0.35)",
                            color: "#fbbf24",
                            fontFamily: "var(--font-cormorant), serif",
                            fontWeight: 500,
                            letterSpacing: "0.15em",
                          }}
                        >
                          {milestone.year}
                        </span>
                      </div>
                      <h3
                        className="text-xl font-medium mb-2"
                        style={{ fontFamily: "var(--font-cormorant), serif", color: "#fde68a", fontSize: "1.35rem" }}
                      >
                        {milestone.title}
                      </h3>
                      {milestone.versions?.length ? (
                        <div className={`flex flex-col gap-4 ${isLeft ? "md:items-end" : "md:items-start"}`}>
                          {milestone.versions.map((version) => (
                            <div
                              key={version.label}
                              className={`flex flex-col gap-1 ${isLeft ? "md:items-end md:text-right" : "md:items-start md:text-left"}`}
                            >
                              <span
                                className="text-xs tracking-widest uppercase"
                                style={{
                                  color: "rgba(251,191,36,0.85)",
                                  fontFamily: "var(--font-lato), sans-serif",
                                  letterSpacing: "0.12em",
                                }}
                              >
                                {version.label}
                              </span>
                              <p
                                className="text-sm leading-relaxed"
                                style={{
                                  color: "rgba(253,230,138,0.7)",
                                  fontFamily: "var(--font-lato), sans-serif",
                                  fontWeight: 300,
                                }}
                              >
                                {version.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: "rgba(253,230,138,0.7)", fontFamily: "var(--font-lato), sans-serif", fontWeight: 300 }}
                        >
                          {milestone.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bloom — pinned to true center of the row (spine + vertical midpoint) */}
                  <div
                    className="order-2 flex justify-center md:absolute md:left-1/2 md:top-1/2 md:z-10 md:-translate-x-1/2 md:-translate-y-1/2"
                    aria-hidden="true"
                  >
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full"
                      style={{
                        background: "rgba(26,5,51,0.8)",
                        border: "2px solid rgba(245,158,11,0.5)",
                        backdropFilter: "blur(12px)",
                        WebkitBackdropFilter: "blur(12px)",
                      }}
                    >
                      <TimelineBloom />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Bottom flourish */}
        <motion.div
          className="flex justify-center mt-16"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
        >
          <svg width="120" height="24" viewBox="0 0 120 24" fill="none" aria-hidden="true">
            <path d="M0 12 Q30 4 60 12 Q90 20 120 12" stroke="rgba(245,158,11,0.4)" strokeWidth="1" fill="none" />
            <circle cx="60" cy="12" r="4" fill="rgba(245,158,11,0.6)" />
          </svg>
        </motion.div>
      </div>
    </section>
  );
}
