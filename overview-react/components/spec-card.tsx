"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";

// The standard North Star metric card: number up front, full metric spec one click away
// (meaning → formula → tracking → caveats). Every card names its identity system so no
// number floats without its coordinate system.
export type MetricSpec = {
  answers: string; notThis: string; formula: string; source: string;
  query?: string; caveats?: string;
};

const ID_LABEL: Record<string, string> = { anon: "anon_token · device", user_id: "user_id · account" };

export function SpecCard({ label, value, sub, id, status = "live", spec, big = false }: {
  label: string; value: string; sub?: string; id: "anon" | "user_id";
  status?: "live" | "pending"; spec: MetricSpec; big?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pending = status === "pending";
  return (
    <Card className={"gap-0 p-5" + (pending ? " border-dashed" : "")}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className={"rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide " +
          (pending ? "bg-amber-500/12 text-amber-600" : "border border-primary/25 bg-primary/8 text-primary/80")}>
          {pending ? "pending" : ID_LABEL[id]}
        </span>
      </div>
      <div className={(big ? "text-4xl" : "text-2xl") + " mt-1.5 font-bold tracking-tight" + (pending ? " text-muted-foreground/40" : "")}>
        {pending ? "—" : value}
      </div>
      {sub && <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{sub}</div>}
      <button type="button" onClick={() => setOpen(!open)}
        className="mt-2 self-start text-[11px] font-medium text-primary/80 hover:text-primary">
        {open ? "Hide spec ▴" : "Formula & tracking ▾"}
      </button>
      {open && (
        <dl className="mt-2 flex flex-col gap-1.5 border-t pt-2 text-[11.5px] leading-relaxed">
          <div><dt className="inline font-semibold">Answers: </dt><dd className="inline text-muted-foreground">{spec.answers}</dd></div>
          <div><dt className="inline font-semibold">Not this: </dt><dd className="inline text-muted-foreground">{spec.notThis}</dd></div>
          <div><dt className="inline font-semibold">Formula: </dt><dd className="inline font-mono text-[10.5px] text-muted-foreground">{spec.formula}</dd></div>
          <div><dt className="inline font-semibold">Source: </dt><dd className="inline text-muted-foreground">{spec.source}</dd></div>
          {spec.query && (
            <pre className="mt-1 overflow-x-auto rounded-md bg-muted/60 p-2 font-mono text-[10px] leading-snug">{spec.query}</pre>
          )}
          {spec.caveats && <div><dt className="inline font-semibold">Caveats: </dt><dd className="inline text-muted-foreground">{spec.caveats}</dd></div>}
        </dl>
      )}
    </Card>
  );
}
