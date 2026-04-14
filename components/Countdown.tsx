"use client";

import { useEffect, useState } from "react";

/** April 30, 2026 end of day, Asia/Ulaanbaatar (UTC+8) */
const DEADLINE_MS = Date.UTC(2026, 3, 30, 15, 59, 59, 999);

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

export function Countdown() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = Math.max(0, DEADLINE_MS - now);
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((diff % (60 * 1000)) / 1000);
  const ended = diff === 0;

  const cells = [
    { label: "\u04e8\u0434\u04e9\u0440", value: days },
    { label: "Цаг", value: hours },
    { label: "Минут", value: minutes },
    { label: "Секунд", value: seconds },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-center text-xs font-medium uppercase tracking-widest text-slate-500">
        Бүртгэлийн эцсийн хугацаа — 2026.04.30
      </p>
      {ended ? (
        <p className="mt-4 text-center text-lg font-semibold text-rose-700">
          Бүртгэл хаагдсан.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cells.map((c) => (
            <div
              key={c.label}
              className="rounded-xl bg-slate-50 px-3 py-4 text-center"
            >
              <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 sm:text-3xl">
                {pad(c.value)}
              </div>
              <div className="mt-1 text-xs text-slate-600">{c.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
