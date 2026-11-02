import { NextResponse } from "next/server";
import { getAdminSession, unauthorized } from "@/lib/guards";

/*
 * GET /api/admin/me
 * Response: { email, role: "admin" | "usher" }
 * Frontend: AdminSidebar filters nav for ushers.
 */

export async function GET() {
  const session = await getAdminSession();
  if (!session) return unauthorized();

  const role = session.role === "usher" ? "usher" : "admin";
  return NextResponse.json({
    email: session.sub,
    role,
  });
}
