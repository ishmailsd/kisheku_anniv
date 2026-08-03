import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/*
 * /admin — Dashboard (analytics). Server component: aggregates directly
 * from MongoDB on every request. Feeds from the same collections the
 * internal notification system writes to.
 */

const MEAL_LABELS: Record<string, string> = {
  chicken: "Chicken",
  fish: "Fish",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  no_preference: "No Preference",
};

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-[11px] uppercase tracking-widest text-amber-100/40">{label}</p>
      <p className="mt-1 font-serif text-3xl text-amber-200">{value}</p>
      {sub && <p className="mt-1 text-xs text-amber-100/50">{sub}</p>}
    </div>
  );
}

export default async function AdminDashboardPage() {
  const [
    rsvpTotal,
    rsvpAttending,
    attendingRows,
    mealGroups,
    pledgeGroups,
    photoCount,
    ashobiActive,
    ashobiUsed,
    unreadMessages,
  ] = await Promise.all([
    db.rsvp.count(),
    db.rsvp.count({ where: { attending: "yes" } }),
    db.rsvp.findMany({ where: { attending: "yes" }, select: { guestCount: true } }),
    db.rsvp.groupBy({ by: ["mealPref"], where: { attending: "yes" }, _count: true }),
    db.pledge.groupBy({ by: ["status"], _count: true, _sum: { amountSLL: true, amountUSD: true } }),
    db.guestPhoto.count(),
    db.ashobiCode.count({ where: { isActive: true } }),
    db.ashobiCode.count({ where: { usedAt: { not: null } } }),
    db.adminNotification.count({ where: { isRead: false } }),
  ]);

  const expectedGuests = attendingRows.reduce((sum, r) => sum + (r.guestCount ?? 1), 0);
  const paid = pledgeGroups.find((g) => g.status === "PAID");
  const pending = pledgeGroups.find((g) => g.status === "PENDING");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Dashboard</h1>
        <p className="text-sm text-amber-100/50">
          {unreadMessages > 0 ? `${unreadMessages} unread message${unreadMessages > 1 ? "s" : ""} in the inbox` : "Inbox is all caught up"}
        </p>
      </header>

      {/* RSVP analytics */}
      <section>
        <h2 className="mb-3 text-xs uppercase tracking-widest text-amber-100/40">RSVPs</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total RSVPs" value={rsvpTotal} />
          <StatCard label="Attending" value={rsvpAttending} sub={`${rsvpTotal - rsvpAttending} declined`} />
          <StatCard label="Expected Guests" value={expectedGuests} sub="incl. plus-ones" />
          <StatCard
            label="Meals"
            value={mealGroups.length}
            sub={mealGroups.map((g) => `${MEAL_LABELS[g.mealPref ?? "no_preference"]}: ${g._count}`).join(" · ") || "No data yet"}
          />
        </div>
      </section>

      {/* Registry analytics */}
      <section>
        <h2 className="mb-3 text-xs uppercase tracking-widest text-amber-100/40">Registry</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Paid Pledges"
            value={paid?._count ?? 0}
            sub={`SLL ${(paid?._sum.amountSLL ?? 0).toLocaleString()} · $${(paid?._sum.amountUSD ?? 0).toLocaleString()}`}
          />
          <StatCard
            label="Pending Pledges"
            value={pending?._count ?? 0}
            sub={`SLL ${(pending?._sum.amountSLL ?? 0).toLocaleString()} · $${(pending?._sum.amountUSD ?? 0).toLocaleString()}`}
          />
          <StatCard label="Photo Uploads" value={photoCount} />
          <StatCard label="Ashobi Codes" value={ashobiActive} sub={`${ashobiUsed} used at least once`} />
        </div>
      </section>
    </div>
  );
}
