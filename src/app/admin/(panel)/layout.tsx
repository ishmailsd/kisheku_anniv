import AdminSidebar from "@/components/admin/AdminSidebar";

/*
 * Layout for all admin panel pages (dashboard, messages, rsvp, registry, ashobi).
 * Auth is enforced by src/proxy.ts — anything under /admin without a valid
 * admin_session cookie is redirected to /admin/login before rendering.
 * The login page lives OUTSIDE this route group, so it doesn't get the sidebar.
 */
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col gap-4 px-4 py-6 md:flex-row md:gap-6">
      <AdminSidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </main>
  );
}
