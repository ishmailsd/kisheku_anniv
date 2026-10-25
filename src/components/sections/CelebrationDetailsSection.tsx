"use client";

import { motion } from "framer-motion";
import { MapPin, Clock, Sparkles, ExternalLink } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import { EVENT_SCHEDULE, SITE_CONFIG } from "@/lib/constants";

const glassStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.07)",
  backdropFilter: "blur(20px) saturate(140%)",
  WebkitBackdropFilter: "blur(20px) saturate(140%)",
  border: "1px solid rgba(255,255,255,0.14)",
  boxShadow: "0 12px 40px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.18)",
};

interface DetailCardProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  delay?: number;
  accentColor?: string;
}

function DetailCard({ icon, title, children, delay = 0, accentColor = "rgba(245,158,11,0.5)" }: DetailCardProps) {
  return (
    <motion.div
      className="rounded-3xl p-8 flex flex-col gap-5 h-full"
      style={glassStyle}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center"
        style={{
          background: "rgba(245,158,11,0.12)",
          border: `1px solid ${accentColor}`,
        }}
      >
        {icon}
      </div>

      <h3
        className="pb-0.5"
        style={{
          fontFamily: "var(--font-great-vibes), cursive",
          fontSize: "2rem",
          color: "#fde68a",
          lineHeight: 1.4,
        }}
      >
        {title}
      </h3>

      <div style={{ width: "40px", height: "1px", background: `linear-gradient(to right, ${accentColor}, transparent)` }} />

      <div className="flex flex-col gap-3 flex-1">{children}</div>
    </motion.div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span
        className="text-xs tracking-widest uppercase"
        style={{ color: "rgba(253,230,138,0.5)", fontFamily: "var(--font-lato), sans-serif" }}
      >
        {label}
      </span>
      <span
        className="text-base break-words"
        style={{ color: "rgba(253,230,138,0.9)", fontFamily: "var(--font-cormorant), serif", fontSize: "1.15rem", lineHeight: 1.5 }}
      >
        {value}
      </span>
    </div>
  );
}

export default function CelebrationDetailsSection() {
  const { venue } = SITE_CONFIG.event;

  return (
    <section id="details" className="section-wrapper" style={{ zIndex: 1 }}>
      <div className="max-w-6xl mx-auto">
        <motion.div
          className="section-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <p className="eyebrow">Come celebrate with us</p>
          <h2>The Celebration</h2>
          <div className="gold-divider" />
          <p
            className="mt-4 max-w-lg mx-auto"
            style={{
              color: "rgba(253,230,138,0.65)",
              fontFamily: "var(--font-cormorant), serif",
              fontSize: "1.15rem",
              lineHeight: 1.7,
            }}
          >
            A day of joy, love, and togetherness. We can&apos;t wait to share this milestone with you.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* When & Where */}
          <DetailCard
            icon={<Sparkles size={24} style={{ color: "#fbbf24" }} />}
            title="When & Where"
            delay={0}
          >
            <InfoRow label="Date" value={SITE_CONFIG.event.displayDate} />
            <InfoRow label="Begins at" value={SITE_CONFIG.event.time.ceremony} />
            <InfoRow label="Venue" value={venue.name} />
            <InfoRow label="Address" value={venue.address} />
            <div className="mt-auto pt-2">
              <GlassButton href={venue.mapsUrl} variant="outline" size="sm" className="gap-2">
                <MapPin size={14} />
                Get Directions
                <ExternalLink size={12} />
              </GlassButton>
            </div>
          </DetailCard>

          {/* Timeline of Events */}
          <DetailCard
            icon={<Clock size={24} style={{ color: "#fbbf24" }} />}
            title="Timeline"
            delay={0.12}
            accentColor="rgba(252,165,165,0.5)"
          >
            <ul className="flex flex-col gap-3 list-none p-0 m-0">
              {EVENT_SCHEDULE.map((item) => (
                <li
                  key={item.label}
                  className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
                >
                  <span
                    style={{
                      color: "rgba(253,230,138,0.9)",
                      fontFamily: "var(--font-cormorant), serif",
                      fontSize: "1.1rem",
                    }}
                  >
                    {item.label}
                  </span>
                  <span
                    className="shrink-0 text-sm tracking-wide"
                    style={{
                      color: "rgba(251,191,36,0.85)",
                      fontFamily: "var(--font-lato), sans-serif",
                    }}
                  >
                    {item.time}
                  </span>
                </li>
              ))}
            </ul>
          </DetailCard>

          {/* Good to Know */}
          <DetailCard
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="1.5" aria-hidden="true">
                <path d="M12 3C12 3 7 7 7 12C7 14.76 9.24 17 12 17C14.76 17 17 14.76 17 12C17 7 12 3 12 3Z" />
                <path d="M12 17V21" />
                <path d="M9 21H15" />
                <path d="M7 8C7 8 4 10 4 13" strokeLinecap="round" />
              </svg>
            }
            title="Good to Know"
            delay={0.24}
            accentColor="rgba(192,132,252,0.45)"
          >
            <InfoRow label="Dress Code" value={SITE_CONFIG.event.dresscode} />
            <InfoRow label="RSVP By" value={SITE_CONFIG.rsvp.displayDeadline} />

            <div className="flex flex-col gap-3 mt-2">
              {[
                { emoji: "✨", text: "Dress code: classy and elegant — we can't wait to see you shine." },
                { emoji: "📸", text: `Share your photos using ${SITE_CONFIG.couple.hashtags.join(" or ")}` },
                { emoji: "🥂", text: "Cocktail hour runs 5:00 – 6:00, ahead of the reception." },
              ].map((note, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="text-lg leading-none mt-0.5">{note.emoji}</span>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "rgba(253,230,138,0.65)", fontFamily: "var(--font-lato), sans-serif", fontWeight: 300 }}
                  >
                    {note.text}
                  </p>
                </div>
              ))}
            </div>
          </DetailCard>
        </div>

        {/* Map */}
        <motion.div
          className="mt-8 rounded-3xl overflow-hidden"
          style={{
            ...glassStyle,
            padding: "2px",
          }}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <div className="relative w-full overflow-hidden rounded-3xl" style={{ height: "280px" }}>
            <iframe
              title={`Map — ${venue.shortName}`}
              src={venue.mapsEmbedUrl}
              width="100%"
              height="280"
              style={{ border: 0, display: "block" }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-1 px-5 py-4"
              style={{
                background: "linear-gradient(to top, rgba(26,5,51,0.85), transparent)",
              }}
            >
              <p style={{ color: "rgba(253,230,138,0.9)", fontFamily: "var(--font-cormorant), serif", fontSize: "1.1rem" }}>
                {venue.shortName}
              </p>
              <p className="text-xs tracking-widest" style={{ color: "rgba(253,230,138,0.55)" }}>
                {venue.address}
              </p>
            </div>
            <div className="absolute bottom-4 right-4">
              <GlassButton href={venue.mapsUrl} variant="gold" size="sm" className="gap-2">
                Open in Google Maps
                <ExternalLink size={13} />
              </GlassButton>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
