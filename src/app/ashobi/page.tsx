import { getAshobiSession } from "@/lib/guards";
import AshobiGate from "@/components/ashobi/AshobiGate";
import AshobiGallery from "@/components/ashobi/AshobiGallery";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ashobi — Sheku & Kish",
  robots: { index: false }, // Private page — keep out of search engines
};

/*
 * /ashobi — code-protected page for Henna Night + Dance content.
 * Server component: reads the ashobi_session cookie.
 *   No valid session → <AshobiGate /> (code entry; POST /api/ashobi/verify)
 *   Valid session    → <AshobiGallery /> (GCS media via /api/ashobi/content; placeholders if empty)
 */
export default async function AshobiPage() {
  const session = await getAshobiSession();

  return (
    <main className="relative z-10 min-h-screen">
      {session ? <AshobiGallery /> : <AshobiGate />}
    </main>
  );
}
