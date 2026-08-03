"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { createPortal } from "react-dom";
import { GALLERY_IMAGES } from "@/lib/constants";

/* Lightbox modal — rendered via portal so it sits above everything */
function Lightbox({
  images,
  activeIndex,
  onClose,
  onPrev,
  onNext,
}: {
  images: typeof GALLERY_IMAGES;
  activeIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const image = images[activeIndex];

  return (
    <>
      {/* Backdrop */}
      <motion.div
        key="lb-backdrop"
        className="fixed inset-0 z-[200]"
        style={{ background: "rgba(10,2,20,0.88)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Image */}
      <motion.div
        key={`lb-img-${activeIndex}`}
        className="fixed z-[201] inset-0 flex items-center justify-center p-6"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.3 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={image.alt}
          className="max-w-full max-h-full rounded-2xl shadow-2xl object-contain"
          style={{ maxHeight: "85vh", maxWidth: "90vw" }}
        />
      </motion.div>

      {/* Controls */}
      <div className="fixed inset-0 z-[202] flex items-center justify-between px-4 pointer-events-none">
        <button
          onClick={onPrev}
          aria-label="Previous"
          className="pointer-events-auto w-11 h-11 rounded-full flex items-center justify-center transition-all"
          style={{
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            backdropFilter: "blur(12px)",
            color: "#fde68a",
          }}
        >
          <ChevronLeft size={20} />
        </button>
        <button
          onClick={onNext}
          aria-label="Next"
          className="pointer-events-auto w-11 h-11 rounded-full flex items-center justify-center transition-all"
          style={{
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            backdropFilter: "blur(12px)",
            color: "#fde68a",
          }}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Close */}
      <button
        onClick={onClose}
        aria-label="Close"
        className="fixed top-5 right-5 z-[203] w-10 h-10 rounded-full flex items-center justify-center transition-all"
        style={{
          background: "rgba(255,255,255,0.1)",
          border: "1px solid rgba(255,255,255,0.15)",
          backdropFilter: "blur(12px)",
          color: "#fde68a",
        }}
      >
        <X size={18} />
      </button>

      {/* Counter */}
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[203] px-4 py-1.5 rounded-full"
        style={{
          background: "rgba(26,5,51,0.6)",
          border: "1px solid rgba(255,255,255,0.12)",
          backdropFilter: "blur(12px)",
          color: "rgba(253,230,138,0.7)",
          fontFamily: "var(--font-cormorant), serif",
          fontSize: "0.9rem",
        }}
      >
        {activeIndex + 1} / {images.length}
      </div>
    </>
  );
}

export default function GallerySection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openLightbox = (index: number) => setActiveIndex(index);
  const closeLightbox = () => setActiveIndex(null);
  const prev = () => setActiveIndex((i) => (i !== null ? (i - 1 + GALLERY_IMAGES.length) % GALLERY_IMAGES.length : 0));
  const next = () => setActiveIndex((i) => (i !== null ? (i + 1) % GALLERY_IMAGES.length : 0));

  /* Keyboard nav */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (activeIndex === null) return;
    if (e.key === "ArrowLeft") prev();
    if (e.key === "ArrowRight") next();
    if (e.key === "Escape") closeLightbox();
  };

  return (
    <section
      id="gallery"
      className="section-wrapper"
      style={{ zIndex: 1 }}
      onKeyDown={handleKeyDown}
    >
      <div className="max-w-6xl mx-auto">
        {/* Heading */}
        <motion.div
          className="section-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <p className="eyebrow">Moments we treasure</p>
          <h2>Our Gallery</h2>
          <div className="gold-divider" />
          <p
            className="mt-4 max-w-md mx-auto"
            style={{
              color: "rgba(253,230,138,0.6)",
              fontFamily: "var(--font-cormorant), serif",
              fontSize: "1.1rem",
              lineHeight: 1.7,
            }}
          >
            A glimpse into the moments that have shaped our story — and the love that continues to grow.
          </p>
        </motion.div>

        {/* Masonry-style grid using CSS columns */}
        <div className="gallery-grid">
          {GALLERY_IMAGES.map((img, index) => (
            <motion.div
              key={index}
              className="gallery-item cursor-pointer"
              style={{ marginBottom: "1rem", breakInside: "avoid" }}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.65, delay: 0.06 * index, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => openLightbox(index)}
              whileHover={{ scale: 1.02 }}
            >
              <div
                className="rounded-2xl overflow-hidden relative"
                style={{
                  border: "1px solid rgba(255,255,255,0.1)",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.src}
                  alt={img.alt}
                  width={img.width}
                  height={img.height}
                  className="w-full block object-cover transition-transform duration-500 hover:scale-105"
                  loading="lazy"
                />
                {/* Overlay on hover */}
                <div
                  className="gallery-overlay absolute inset-0 flex items-end p-4"
                  style={{
                    background: "linear-gradient(to top, rgba(26,5,51,0.7) 0%, transparent 60%)",
                    opacity: 0,
                    transition: "opacity 0.3s ease",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.opacity = "1"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.opacity = "0"; }}
                >
                  <p
                    className="text-xs tracking-widest uppercase"
                    style={{ color: "rgba(253,230,138,0.7)", fontFamily: "var(--font-lato), sans-serif" }}
                  >
                    {img.alt}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Lightbox Portal */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {activeIndex !== null && (
              <Lightbox
                images={GALLERY_IMAGES}
                activeIndex={activeIndex}
                onClose={closeLightbox}
                onPrev={prev}
                onNext={next}
              />
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
