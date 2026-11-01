import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/*
 * /admin — Dashboard (analytics). Invite RSVPs live under /admin/invites;
 * this page covers registry, photos, ashobi, and inbox unread.
 */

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
    inviteTotal,
    inviteYes,
    inviteNo,
    invitePending,
    attendingParties,
    pledgeGroups,
    photoCount,
    ashobiActive,
    ashobiUsed,
    unreadMessages,
  ] = await Promise.all([
    db.inviteParty.count(),
    db.inviteParty.count({ where: { attending: "yes" } }),
    db.inviteParty.count({ where: { attending: "no" } }),
    db.inviteParty.count({ where: { attending: null } }),
    db.inviteParty.findMany({
      where: { attending: "yes" },
      select: { seatsClaimed: true, seatsAllowed: true },
    }),
    db.pledge.groupBy({ by: ["status"], _count: true, _sum: { amountSLL: true, amountUSD: true } }),
    db.guestPhoto.count(),
    db.ashobiCode.count({ where: { isActive: true } }),
    db.ashobiCode.count({ where: { usedAt: { not: null } } }),
    db.adminNotification.count({ where: { isRead: false } }),
  ]);

  const expectedGuests = attendingParties.reduce(
    (sum, p) => sum + (p.seatsClaimed ?? p.seatsAllowed),
    0
  );
  const paid = pledgeGroups.find((g) => g.status === "PAID");
  const pending = pledgeGroups.find((g) => g.status === "PENDING");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Dashboard</h1>
        <p className="text-sm text-amber-100/50">
          {unreadMessages > 0
            ? `${unreadMessages} unread message${unreadMessages > 1 ? "s" : ""} in the inbox`
            : "Inbox is all caught up"}
        </p>
      </header>

      <section>
        <h2 className="mb-3 text-xs uppercase tracking-widest text-amber-100/40">Invites</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Parties sent" value={inviteTotal} />
          <StatCard label="Coming" value={inviteYes} sub={`${inviteNo} declined`} />
          <StatCard label="Awaiting reply" value={invitePending} />
          <StatCard label="Expected guests" value={expectedGuests} sub="from yes RSVPs" />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xs uppercase tracking-widest text-amber-100/40">Registry & media</h2>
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
