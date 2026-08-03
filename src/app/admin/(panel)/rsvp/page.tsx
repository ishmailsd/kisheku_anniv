import { db } from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

/*
 * /admin/rsvp — read-only RSVP list, newest first. Server component.
 */

const MEAL_LABELS: Record<string, string> = {
  chicken: "Chicken",
  fish: "Fish",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  no_preference: "No pref",
};

export default async function AdminRsvpPage() {
  const rsvps = await db.rsvp.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">RSVPs</h1>
        <p className="text-sm text-amber-100/50">{rsvps.length} total</p>
      </header>

      {rsvps.length === 0 ? (
        <div className="glass rounded-2xl py-12 text-center text-sm text-amber-100/40">
          No RSVPs yet — they'll appear here as guests submit the form.
        </div>
      ) : (
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-widest text-amber-100/40">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Attending</th>
                <th className="px-4 py-3">Guests</th>
                <th className="px-4 py-3">Meal</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {rsvps.map((r) => (
                <tr key={r.id} className="border-b border-white/5 text-amber-100/70">
                  <td className="px-4 py-3 text-amber-100">
                    {r.firstName} {r.lastName}
                  </td>
                  <td className="px-4 py-3">
                    <div>{r.email}</div>
                    {r.phone && <div className="text-xs text-amber-100/40">{r.phone}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs",
                        r.attending === "yes"
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                          : "border-white/10 bg-white/5 text-amber-100/40"
                      )}
                    >
                      {r.attending === "yes" ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="px-4 py-3">{r.attending === "yes" ? r.guestCount ?? 1 : "—"}</td>
                  <td className="px-4 py-3">
                    {r.mealPref ? MEAL_LABELS[r.mealPref] : "—"}
                    {r.dietary && <div className="text-xs text-amber-100/40">{r.dietary}</div>}
                  </td>
                  <td className="max-w-[200px] px-4 py-3">
                    {r.message ? (
                      <span className="line-clamp-2 text-xs italic text-amber-100/50">“{r.message}”</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-amber-100/40">
                    {r.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
