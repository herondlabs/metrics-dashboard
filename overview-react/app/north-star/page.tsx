"use client";

import { Line, LineChart, XAxis, YAxis, CartesianGrid } from "recharts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Section, ErrorCard, fmtNum, fmtCompact } from "@/components/dash";
import { SpecCard } from "@/components/spec-card";
import { useWeb3NorthStar, MODELED, type NorthStar } from "@/lib/web3northstar";

const NSM_SPEC = {
  answers: "How many distinct Herond browsers are crypto-native right now: browsed ≥1 tier-1 web3 domain OR used the wallet, last 30 days.",
  notThis: "Not a SUM of the two arms — one anon in both counts once. Not tier-2 (x.com etc.) — that is modeled sizing only. Extension wallets not yet instrumented.",
  formula: "COUNT(DISTINCT anon_token): domain_view∈tier1(30d) ∪ wallet_status(present)/wallet_connect(30d)",
  source: "domain_view + wallet_status/wallet_connect · sources/herond_us/web3_ns_headline.sql",
  query: "SELECT COUNT(DISTINCT anon) FROM (tier1_browsing UNION ALL wallet_events) -- full query: web3_ns_headline.sql",
  caveats: "domain_view ships on 2.6.7+ only (ramping). Wallet arm is a floor: most wallet events lack anon_token.",
};

export default function NorthStarPage() {
  const { data, error } = useWeb3NorthStar();
  if (error) return <main className="mx-auto max-w-[1180px] px-6 py-8"><ErrorCard error={error} /></main>;
  return (
    <main className="mx-auto flex max-w-[1180px] flex-col gap-10 px-6 py-8">
      <header>
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-6 bg-primary" /> North Star · Web3 Audience
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">North Star</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          One number the whole company grows: distinct browsers that touch web3 — browse a
          tier-1 crypto site or use a wallet. Every block below states its formula, its
          tracking source, and its identity system. Deduped union, never a sum.
        </p>
      </header>
      {!data ? <Skeleton className="h-64 w-full" /> : <>
        <Hero d={data} />
        <ContextRings d={data} />
        <FunnelSection d={data} />
        <NsmZoom d={data} />
        <QwaSection d={data} />
        <ConditionsPanel />
      </>}
    </main>
  );
}

function Hero({ d }: { d: NorthStar }) {
  const h = d.headline;
  const trend = d.weekly.map((w) => ({ ...w, label: w.week.slice(5) }));
  return (
    <Section title="The number" aside={<span className="text-sm text-muted-foreground">rolling 30 days · deduped union on anon_token</span>}>
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <SpecCard big label="Web3 Audience · 30d" id="anon" spec={NSM_SPEC}
          value={fmtNum(h.nsm_30d)}
          sub={`${h.nsm_pct}% of ${fmtCompact(h.mau_30d)} tracked browsers · browsing ${fmtCompact(h.browsing_only_30d)} · wallet ${fmtCompact(h.wallet_only_30d)} · both ${fmtCompact(h.both_30d)}`} />
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Weekly trend</div>
          <ChartContainer config={{ nsm: { label: "Web3 Audience", color: "#3373f6" } }} className="mt-3 h-36 w-full">
            <LineChart data={trend} margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis width={36} tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="nsm" stroke="var(--color-nsm)" strokeWidth={2} dot={false} />
            </LineChart>
          </ChartContainer>
          <div className="mt-2 text-[11px] text-muted-foreground">Complete ISO weeks only · domain_view live since 2026-06-30, read as early signal.</div>
        </Card>
      </div>
    </Section>
  );
}

function ContextRings({ d }: { d: NorthStar }) {
  const nsm = d.headline.nsm_30d;
  const qwaLatest = d.qwa.reduce((s, w) => Math.max(s, w.verified), 0);
  const rings = [
    { key: "modeled", label: `Modeled potential ~${fmtCompact(MODELED.total)}`, cls: "border-dashed border-muted-foreground/40 bg-muted/20", note: `tier-2 co-visitation estimate · as of ${MODELED.asOf} · NOT a KPI` },
    { key: "nsm", label: `★ Web3 Audience ${fmtNum(nsm)}`, cls: "border-primary/50 bg-primary/5", note: "deterministic · tier-1 ∪ wallet · anon" },
    { key: "qwa", label: `QWA verified ${fmtNum(qwaLatest)}/wk peak`, cls: "border-emerald-500/50 bg-emerald-500/5", note: "quest-verified action · user_id" },
  ];
  return (
    <Section title="Where it sits" aside={<span className="text-sm text-muted-foreground">estimate ⊃ audience ⊃ verified action</span>}>
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <Card className="flex flex-col items-stretch gap-2 p-5">
          {rings.map((r, i) => (
            <div key={r.key} className={`rounded-xl border p-3 ${r.cls}`} style={{ marginLeft: i * 24, marginRight: i * 24 }}>
              <div className="text-sm font-semibold">{r.label}</div>
              <div className="text-[11px] text-muted-foreground">{r.note}</div>
            </div>
          ))}
        </Card>
        <Card className="gap-0 p-5 text-sm leading-relaxed text-muted-foreground">
          <div className="text-xs font-medium uppercase tracking-wider">Benchmark</div>
          <p className="mt-2">Wallet-in-browser industry norm: <b className="text-foreground">1–3% of MAU</b> (Brave ≈1%). Herond verified ≈1.3% — on par.</p>
          <p className="mt-2">Vietnam crypto ownership: <b className="text-foreground">17–21%</b> of population. The gap vs our 2.1% browsing baseline is the web2→web3 conversion headroom (H2 strategy).</p>
        </Card>
      </div>
    </Section>
  );
}

// FunnelSection, NsmZoom, QwaSection, ConditionsPanel are added in Tasks 5–6.
function FunnelSection({ d }: { d: NorthStar }) { void d; return null; }
function NsmZoom({ d }: { d: NorthStar }) { void d; return null; }
function QwaSection({ d }: { d: NorthStar }) { void d; return null; }
function ConditionsPanel() { return null; }
