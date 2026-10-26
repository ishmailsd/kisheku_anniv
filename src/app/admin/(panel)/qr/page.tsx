"use client";

import { useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { SITE_CONFIG } from "@/lib/constants";

/*
 * /admin/qr — printable table QR codes for the guest photo wall.
 * URL: {APP_URL}/guest-photos?table={n}
 */

export default function AdminQrPage() {
  const [tableCount, setTableCount] = useState(10);
  // Prefer the live browser origin (shekish.com in prod). Env is fallback for SSR/print.
  const base =
    (typeof window !== "undefined" ? window.location.origin : "") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://shekish.com";

  const tables = useMemo(
    () => Array.from({ length: Math.min(40, Math.max(1, tableCount)) }, (_, i) => i + 1),
    [tableCount]
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-amber-200">Table QR Codes</h1>
        <p className="text-sm text-amber-100/50">
          Print and place on tables — guests scan to open the photo wall (no SMS needed).
        </p>
      </header>

      <div className="glass flex flex-wrap items-end gap-3 rounded-2xl p-4 print:hidden">
        <div>
          <label className="form-label" htmlFor="tables">
            Number of tables
          </label>
          <input
            id="tables"
            type="number"
            min={1}
            max={40}
            className="form-input w-28"
            value={tableCount}
            onChange={(e) => setTableCount(Number(e.target.value) || 1)}
          />
        </div>
        <button type="button" className="glass-btn !px-4 !py-2.5 !text-sm" onClick={() => window.print()}>
          Print
        </button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
        {tables.map((n) => {
          const url = `${base}/guest-photos?table=${n}`;
          return (
            <div
              key={n}
              className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white p-6 text-center text-purple-950 print:break-inside-avoid"
            >
              <p className="font-script text-2xl text-amber-700">{SITE_CONFIG.couple.combinedName}</p>
              <p className="text-xs uppercase tracking-widest text-purple-900/50">Table {n}</p>
              <QRCode value={url} size={160} level="M" />
              <p className="text-sm font-medium">Scan to share photos</p>
              <p className="max-w-[12rem] break-all text-[10px] text-purple-900/40">{url}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
