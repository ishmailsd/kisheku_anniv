import Navigation from "@/components/Navigation";
import HeroSection from "@/components/sections/HeroSection";
import OurJourneySection from "@/components/sections/OurJourneySection";
import CelebrationDetailsSection from "@/components/sections/CelebrationDetailsSection";
import GallerySection from "@/components/sections/GallerySection";
import RSVPSection from "@/components/sections/RSVPSection";
import RegistrySection from "@/components/sections/RegistrySection";
import GuestPhotoTeaser from "@/components/sections/GuestPhotoTeaser";
import Footer from "@/components/Footer";
import FloatingPetals from "@/components/ui/FloatingPetals";

export default function HomePage() {
  return (
    <>
      {/* Floating petals layer — above bg, below content */}
      <FloatingPetals count={24} />

      {/* Sticky navigation */}
      <Navigation />

      {/* Page content */}
      <main>
        <HeroSection />

        {/* Decorative section separator */}
        <SectionSeparator />

        <OurJourneySection />

        <SectionSeparator />

        <CelebrationDetailsSection />

        <SectionSeparator />

        <GallerySection />

        <SectionSeparator />

        <RSVPSection />

        <SectionSeparator />

        <RegistrySection />

        <SectionSeparator />

        <GuestPhotoTeaser />
      </main>

      <Footer />
    </>
  );
}

/* Thin decorative line between sections */
function SectionSeparator() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "relative",
        zIndex: 1,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px",
        padding: "0 1.5rem",
      }}
    >
      <div
        style={{
          flex: 1,
          maxWidth: "280px",
          height: "1px",
          background: "linear-gradient(to left, rgba(245,158,11,0.3), transparent)",
        }}
      />
      {/* Small diamond */}
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <rect x="5" y="0" width="7" height="7" rx="0.5" fill="rgba(245,158,11,0.5)" transform="rotate(45 5 5)" />
      </svg>
      <div
        style={{
          flex: 1,
          maxWidth: "280px",
          height: "1px",
          background: "linear-gradient(to right, rgba(245,158,11,0.3), transparent)",
        }}
      />
    </div>
  );
}
