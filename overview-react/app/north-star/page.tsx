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
  const browsingPct = ((d.headline.browsing_30d / Math.max(1, d.headline.mau_30d)) * 100).toFixed(1);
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
          <p className="mt-2">Wallet-in-browser industry norm: <b className="text-foreground">1–3% of MAU</b> (Brave ≈1%). Herond verified ≈1.3% (Jul 2026 analysis) — on par.</p>
          <p className="mt-2">Vietnam crypto ownership: <b className="text-foreground">17–21%</b> of population. The gap vs our {browsingPct}% browsing baseline is the web2→web3 conversion headroom (H2 strategy).</p>
        </Card>
      </div>
    </Section>
  );
}

// Task 5–6: Funnel, NSM zoom, QWA, conditions panels
const LAYER_FEATURES: Record<string, string[]> = {
  mau: [], exposed: ["New-tab banner", "points.herond.org"],
  nsm: ["Quest destinations → tier-1", "Tier-2 nurture pool"],
  wallet_created: ["Wallet onboarding funnel"],
  qwa: ["Deposit quest", "Swap quests"],
  retained_qwa: ["Check-in streak", "Leaderboard", "Lucky spin"],
};

const CAT_COLORS = ["#3373f6", "#6633ff", "#16c784", "#f59e0b", "#0094c7", "#e0264f", "#a855f7"];

function FunnelSection({ d }: { d: NorthStar }) {
  const live = d.funnel.filter((r) => r.users != null);
  return (
    <Section title="The funnel" aside={<span className="text-sm text-muted-foreground">each edge names the features that push it — the lowest conversion is the work</span>}>
      <Card className="gap-0 p-2">
        {d.funnel.map((r, i) => {
          const prevLive = [...d.funnel.slice(0, i)].reverse().find((p) => p.users != null);
          const conv = r.users != null && prevLive?.users ? Math.round((r.users / prevLive.users) * 1000) / 10 : null;
          const width = r.users != null && live[0]?.users ? Math.max(8, (r.users / live[0].users) * 100) : 8;
          return (
            <div key={r.layer_key} className={"flex items-center gap-4 px-3 py-3" + (i > 0 ? " border-t" : "")}>
              <span className="w-6 flex-none text-xs font-bold text-muted-foreground">L{r.layer_order}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className={"text-sm font-medium" + (r.layer_key === "nsm" ? " text-primary" : "")}>{r.label}</span>
                  <span className="rounded-full bg-muted px-1.5 py-px text-[9px] font-semibold uppercase text-muted-foreground">{r.id_system}</span>
                  {r.status === "pending" && <span className="rounded-full bg-amber-500/12 px-1.5 py-px text-[9px] font-bold uppercase text-amber-600">pending</span>}
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                  <div className={"h-full rounded-full " + (r.status === "pending" ? "bg-muted-foreground/25" : r.layer_key === "nsm" ? "bg-primary" : "bg-primary/50")} style={{ width: `${width}%` }} />
                </div>
                {(LAYER_FEATURES[r.layer_key]?.length ?? 0) > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {LAYER_FEATURES[r.layer_key]?.map((f) => (
                      <span key={f} className="rounded-md border px-1.5 py-px text-[10px] text-muted-foreground">{f}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="w-24 flex-none text-right">
                <div className="text-lg font-bold tabular-nums">{r.users != null ? fmtCompact(r.users) : "—"}</div>
                {conv != null && (
                  conv > 100
                    ? <div className="text-[11px] tabular-nums text-muted-foreground">⊇ L{prevLive!.layer_order} · superset</div>
                    : <div className="text-[11px] tabular-nums text-muted-foreground">{conv}% of L{prevLive!.layer_order}</div>
                )}
              </div>
            </div>
          );
        })}
      </Card>
      <p className="mt-2 text-[11px] text-muted-foreground">L5 QWA counts wallet ∪ deposit ∪ swap — wallet-creation is one of its own conditions, so L5 can exceed L4 by construction.</p>
    </Section>
  );
}

function NsmZoom({ d }: { d: NorthStar }) {
  const h = d.headline;
  const parts = [
    { key: "browsing_only", label: "Browsing only", v: h.browsing_only_30d },
    { key: "both", label: "Browsing + wallet", v: h.both_30d },
    { key: "wallet_only", label: "Wallet only", v: h.wallet_only_30d },
  ];
  const total = Math.max(1, h.nsm_30d);
  const catTotal = Math.max(1, d.category.reduce((s, c) => s + c.anons, 0));
  // Growth accounting needs >=2 COMPLETE calendar months (in-progress month excluded —
  // matches the contract in web3_ns_flow.sql). Gate on completed months, not row count.
  const currentMonth = new Date().toISOString().slice(0, 7);
  const completeFlow = d.flow.filter((m) => m.month.slice(0, 7) < currentMonth);
  const flowReady = completeFlow.length >= 2;
  return (
    <Section title="Inside the NSM" aside={<span className="text-sm text-muted-foreground">what kind of web3 users we have, and what they browse</span>}>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Union breakdown · 30d · anon</div>
          <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full">
            {parts.map((p, i) => (
              <div key={p.key} style={{ width: `${(p.v / total) * 100}%`, background: CAT_COLORS[i] }} />
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-1.5">
            {parts.map((p, i) => (
              <div key={p.key} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CAT_COLORS[i] }} />
                <span className="flex-1">{p.label}</span>
                <span className="font-semibold tabular-nums">{fmtNum(p.v)}</span>
                <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{Math.round((p.v / total) * 100)}%</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Wallet arm is a floor (only wallet_status/wallet_connect carry anon_token). Grows as instrumentation lands.</div>
        </Card>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">What the browsing arm visits · 14d · external tier-1 categories</div>
          <div className="mt-3 flex flex-col">
            {d.category.map((c, i) => (
              <div key={c.category} className={"flex items-center gap-3 py-2" + (i > 0 ? " border-t" : "")}>
                <span className="flex w-28 flex-none items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />
                  <span className="truncate">{c.category}</span>
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full" style={{ width: `${Math.max(2, (c.anons / catTotal) * 100)}%`, background: CAT_COLORS[i % CAT_COLORS.length] }} />
                </span>
                <span className="w-12 flex-none text-right text-sm font-semibold tabular-nums">{fmtCompact(c.anons)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className={"mt-4 gap-0 p-5" + (flowReady ? "" : " border-dashed")}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Growth accounting · monthly · new / retained / resurrected / churned</span>
          {!flowReady && <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-600">unlocks ~09/2026 · needs ≥2 complete months</span>}
        </div>
        {flowReady ? (
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
            {(() => { const m = completeFlow[completeFlow.length - 1]; return [
              { l: "NSM", v: m.nsm }, { l: "New", v: m.new_users }, { l: "Retained", v: m.retained },
              { l: "Resurrected", v: m.resurrected }, { l: "Churned (prev)", v: -m.churned_prev },
            ].map((x) => (
              <div key={x.l}>
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{x.l}</div>
                <div className={"text-xl font-bold tabular-nums" + (x.v < 0 ? " text-red-500" : "")}>{x.v < 0 ? `−${fmtNum(-x.v)}` : fmtNum(x.v)}</div>
              </div>
            )); })()}
          </div>
        ) : (
          <div className="mt-2 text-sm text-muted-foreground">NSM(t) = NSM(t−1) + new + resurrected − churned. domain_view is live since 2026-06-30 — the first complete comparison lands with the August close.</div>
        )}
      </Card>
    </Section>
  );
}

const QWA_SPEC = {
  answers: "How many users completed a REAL web3 action (create wallet, deposit, swap), quest-verified, per week.",
  notThis: "Not browsing intent. Not raw wallet UI clicks — only quest completions with status=success. Deduped by user_id.",
  formula: "COUNT(DISTINCT user_id): complete_quest/claim_quest · status=success · task ∈ {create_keyless_wallet, first_deposit, first_swap, daily_send_swap, onboarding_swap}",
  source: "quest events · sources/herond_us/web3_ns_qwa.sql",
  caveats: "user_id ≠ anon_token: cannot cross with browsing/retention until ID unification lands (conditions #2).",
};

function QwaSection({ d }: { d: NorthStar }) {
  const trend = d.qwa.map((w) => ({ ...w, label: w.week.slice(5) }));
  return (
    <Section title="Quality core — QWA" aside={<span className="text-sm text-muted-foreground">QWA = Retained × Web3 Conversion (Leadership Decision #1)</span>}>
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col gap-4">
          <SpecCard label="QWA verified · weekly" id="user_id" spec={QWA_SPEC}
            value={fmtNum(trend[trend.length - 1]?.verified ?? 0)}
            sub={`funded ${fmtNum(trend[trend.length - 1]?.funded ?? 0)} (deposit ∪ swap) · latest complete week`} />
          <SpecCard label="Retained QWA · D7/D30" id="user_id" status="pending"
            value="—" sub="Blocked: quest events have no anon_token, browsing has no user_id — see conditions #2."
            spec={{ answers: "Of QWA users, how many come back and act again — the Retained arm of the leadership formula.",
              notThis: "Not browser retention — retention of verified web3 actors specifically.",
              formula: "QWA users in week W with a success action in W+1 (D7) / W+4 (D30)",
              source: "PENDING · needs anon_token↔user_id unification (tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §3)" }} />
        </div>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Verified vs funded · weekly · user_id</div>
          <ChartContainer config={{ verified: { label: "Verified", color: "#3373f6" }, funded: { label: "Funded", color: "#16c784" } }} className="mt-3 h-48 w-full">
            <LineChart data={trend} margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis width={36} tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="verified" stroke="var(--color-verified)" strokeWidth={2} dot={false} />
              <Line dataKey="funded" stroke="var(--color-funded)" strokeWidth={2} dot={false} />
            </LineChart>
          </ChartContainer>
        </Card>
      </div>
    </Section>
  );
}

const CONDITIONS = [
  { name: "Client-side allowlist + tier param on domain_view", status: "ticketed", unlocks: "Data quality + privacy (P1)", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §1" },
  { name: "anon_token on quest/wallet/banner events", status: "pending", unlocks: "L6 Retained QWA · true deduped wallet arm · L2 Exposed", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §3" },
  { name: "Extension-wallet detection event", status: "pending", unlocks: "Wallet arm covers MetaMask/Phantom etc. (definition part b2)", ref: "new browser event — match installed extension IDs" },
  { name: "subdomain param for own properties", status: "pending", unlocks: "L2 Exposed via points.herond.org", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §2" },
  { name: "web3_rpc_detected revival or deprecation", status: "broken", unlocks: "Allowlist-independent web3 signal", ref: "dead since 2026-06-11 · tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md" },
  { name: "Fix auto-firing deposit event", status: "broken", unlocks: "Trustworthy L4→L5 edge", ref: "click_portfolio_deposit_modal_receive_button · tickets §5" },
] as const;

const COND_STYLE: Record<string, string> = {
  ticketed: "bg-primary/10 text-primary", pending: "bg-amber-500/12 text-amber-600", broken: "bg-red-500/10 text-red-600",
};

function ConditionsPanel() {
  return (
    <Section title="Necessary & sufficient" aside={<span className="text-sm text-muted-foreground">what product + instrumentation must ship for the NSM to be fully measurable and growable</span>}>
      <Card className="gap-0 overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-[10.5px] uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5 text-left font-semibold">Condition</th>
              <th className="px-4 py-2.5 text-left font-semibold">Status</th>
              <th className="px-4 py-2.5 text-left font-semibold">Unlocks</th>
            </tr>
          </thead>
          <tbody>
            {CONDITIONS.map((c) => (
              <tr key={c.name} className="border-b align-top last:border-0">
                <td className="px-4 py-2.5">
                  <div className="font-medium">{c.name}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">{c.ref}</div>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${COND_STYLE[c.status]}`}>{c.status}</span>
                </td>
                <td className="px-4 py-2.5 text-muted-foreground">{c.unlocks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}
