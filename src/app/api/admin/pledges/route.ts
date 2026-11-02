import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import type { Prisma, PledgeStatus } from "@prisma/client";

/*
 * GET /api/admin/pledges
 *   Query:
 *     status=PENDING|PAID|CANCELLED  (optional; omit = all)
 *     itemId=<ObjectId>              (optional gift filter)
 *     q=<search>                     (optional name/email/phone)
 *     limit=1..500                   (default 200)
 *
 *   Response: { pledges: [...] } with item { id, name }
 *
 * Frontend:
 *   - Pending strip: ?status=PENDING
 *   - Contributions table: status / itemId / q
 *
 * Admin-only. Additive filters — existing ?status=PENDING callers unchanged.
 */

const STATUSES = new Set(["PENDING", "PAID", "CANCELLED"]);

export async function GET(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const statusRaw = req.nextUrl.searchParams.get("status")?.trim().toUpperCase();
  const itemId = req.nextUrl.searchParams.get("itemId")?.trim() || undefined;
  const q = req.nextUrl.searchParams.get("q")?.trim() || undefined;
  const limitRaw = Number(req.nextUrl.searchParams.get("limit") ?? "200");
  const limit = Number.isFinite(limitRaw)
    ? Math.min(500, Math.max(1, Math.floor(limitRaw)))
    : 200;

  const where: Prisma.PledgeWhereInput = {};
  if (statusRaw && STATUSES.has(statusRaw)) {
    where.status = statusRaw as PledgeStatus;
  }
  if (itemId) where.itemId = itemId;

  // Fetch a bit extra when searching in memory (Mongo-friendly)
  const fetchTake = q ? Math.min(500, limit * 5) : limit;

  const rows = await db.pledge.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: fetchTake,
    include: { item: { select: { id: true, name: true } } },
  });

  let pledges = rows;
  if (q) {
    const needle = q.toLowerCase();
    pledges = rows
      .filter(
        (p) =>
          p.guestName.toLowerCase().includes(needle) ||
          (p.guestEmail ?? "").toLowerCase().includes(needle) ||
          (p.guestPhone ?? "").toLowerCase().includes(needle)
      )
      .slice(0, limit);
  }

  return NextResponse.json({ pledges });
}
