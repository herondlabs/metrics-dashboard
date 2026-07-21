"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { subscribeLoading, isLoading } from "@/lib/duckdb";

// Full-screen 0→100% loader shown while the dashboard's data (and the one-time
// DuckDB-WASM engine download) is loading, so a slow first paint doesn't read as a
// frozen page. The percentage eases toward ~90% while work is in flight and snaps to
// 100% the moment data is ready, then fades out.
export function LoadingOverlay() {
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const [pct, setPct] = useState(6);

  useEffect(() => {
    let wasLoading = false;
    let delayT: ReturnType<typeof setTimeout> | undefined;
    let hideT: ReturnType<typeof setTimeout> | undefined;
    let tick: ReturnType<typeof setInterval> | undefined;

    const start = () => {
      setDone(false);
      setPct(6);
      clearTimeout(hideT);
      // reveal only if still loading after a beat — avoids a flash on fast navigation
      delayT = setTimeout(() => setShow(true), 140);
      clearInterval(tick);
      tick = setInterval(() => setPct((p) => (p >= 90 ? p : p + Math.max(0.5, (90 - p) * 0.05))), 100);
    };
    const finish = () => {
      clearTimeout(delayT);
      clearInterval(tick);
      setPct(100);
      setDone(true);
      hideT = setTimeout(() => { setShow(false); setDone(false); setPct(6); }, 500);
    };
    const update = () => {
      const now = isLoading();
      if (now && !wasLoading) start();
      else if (!now && wasLoading) finish();
      wasLoading = now;
    };
    update();
    const unsub = subscribeLoading(update);
    return () => { unsub(); clearTimeout(delayT); clearTimeout(hideT); clearInterval(tick); };
  }, []);

  if (!show) return null;
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background transition-opacity duration-500",
        done && "pointer-events-none opacity-0",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#3373f6] to-[#6633ff] text-sm font-bold text-white">H</span>
        <span className="text-lg font-bold tracking-tight">Herond Metrics</span>
      </div>
      <div className="h-1.5 w-56 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#3373f6] to-[#6633ff] transition-[width] duration-200 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="text-sm font-medium tabular-nums text-muted-foreground">{Math.round(pct)}% · loading dashboard…</div>
    </div>
  );
}
