import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";

/*
 * GET /api/admin/pledges?status=PENDING
 *   Response: { pledges: [...] } with item name
 *
 * Used by /admin/registry to confirm manual payments.
 */

export async function GET(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const status = req.nextUrl.searchParams.get("status") ?? undefined;

  const pledges = await db.pledge.findMany({
    where: status ? { status: status as "PENDING" | "PAID" | "CANCELLED" } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { item: { select: { name: true } } },
  });

  return NextResponse.json({ pledges });
}
