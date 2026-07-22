"use client";

import { Line, LineChart, XAxis, YAxis, CartesianGrid } from "recharts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { Section, ErrorCard, fmtNum, fmtCompact } from "@/components/dash";
import { SpecCard } from "@/components/spec-card";
import { WorldMap } from "@/components/world-map";
import {
  useWeb3NorthStar, WHITELIST, TIER2_COVISIT, TIER2_BASELINE_PCT, HEROND_SURFACE, type NorthStar,
} from "@/lib/web3northstar";

// ---------------------------------------------------------------------------
// Copy principle: headlines and labels use everyday words ("users", "visited a
// crypto site"). The exact technical definition — event names, token names,
// SQL — lives inside each card's "Formula & tracking" expansion, unchanged.
// ---------------------------------------------------------------------------

const CONFIRMED_SPEC = {
  answers: "How many users we can PROVE touched web3 in the last 30 days: they visited at least one site on our curated crypto list (tier-1), or used the built-in wallet.",
  notThis: "Not a sum of the two behaviours — someone who did both is counted once. Doesn't include mixed sites like x.com (that's Potential). Extension wallets (MetaMask…) aren't measurable yet.",
  formula: "COUNT(DISTINCT anon_token): domain_view∈tier1(30d) ∪ wallet_status(wallet_present)/wallet_connect(30d)",
  source: "domain_view + wallet_status/wallet_connect · sources/herond_us/web3_ns_headline.sql",
  query: "SELECT COUNT(DISTINCT anon) FROM (tier1_browsing UNION ALL wallet_events) -- full query: web3_ns_headline.sql",
  caveats: "domain_view ships on browser 2.6.7+ only (still rolling out) — real count is higher. Wallet side is a floor: most wallet events don't carry anon_token yet.",
};

const AUDIENCE_SPEC = {
  answers: "The North Star total: how many users touch web3 — the sum of Confirmed (proven) and Potential (our web3 surface + statistical estimate). One user never counts twice across the two parts.",
  notThis: "Not all provable individuals — the Potential part is opportunity, not proof. Read the two component cards for what each part really is.",
  formula: "Web3 Audience = Confirmed + Potential = COUNT(DISTINCT anon_token: tier1 ∪ wallet ∪ herond-owned, 30d) + Σ max(co-visit %) over tier-2-only anons",
  source: "web3_ns_headline.sql (potential_30d) · % = ÷ mau_30d (distinct browsing users, 30d)",
  caveats: "The two parts carry different confidence: Confirmed is exact, Potential is a labeled estimate. When reporting externally, always show the split.",
};

const POTENTIAL_SPEC = {
  answers: "The opportunity on top of Confirmed: everyone who visited herond.org (our own web3 product — counted in full, a product decision) but hasn't touched a crypto site or the wallet yet, plus a statistical estimate of crypto-interested people we only see on mixed sites (x.com, Discord…).",
  notThis: "Does NOT include Confirmed users — this card is only the not-yet-confirmed remainder, so Confirmed + Potential adds up without double counting. Not a list of provable individuals.",
  formula: "COUNT(DISTINCT anon_token: herond-owned domains(30d)) − confirmed overlap  +  Σ max(co-visit %) over tier-2-only anons",
  source: "web3_ns_headline.sql (herond_only_30d + tier2_weighted_30d) · tier-2 % from reports/web3-audience/tier2_covisit.csv",
  caveats: `Herond-site visitors counted 100% by definition — measured ${HEROND_SURFACE.covisitPct}% of them (as of ${HEROND_SURFACE.asOf}) also browse other crypto sites, so this slice is opportunity, not proof. Tier-2 % refreshed monthly with the analysis.`,
};

// ---- Geography (estimated) --------------------------------------------------
// Exact per-user geography is impossible today: domain_view (the event behind the
// North Star) carries no location, and no shared key links it to any event that does.
// Honest fallback: the Confirmed platform split IS exact, and each platform's overall
// country mix IS measured (GA4 for mobile, user_engagement for desktop) — so we
// allocate proportionally and label the result an estimate.
const dispName = typeof Intl !== "undefined" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
// world-atlas (the map file) uses a few names that differ from GA4 / Intl English names.
const MAP_NAME_ALIAS: Record<string, string> = {
  "United States": "United States of America", "Czech Republic": "Czechia",
  "Bosnia & Herzegovina": "Bosnia and Herz.", "Bosnia and Herzegovina": "Bosnia and Herz.",
  "Dominican Republic": "Dominican Rep.", "Myanmar (Burma)": "Myanmar",
  "Côte d'Ivoire": "Côte d'Ivoire", "Hong Kong": "Hong Kong", "Laos": "Laos",
  "South Sudan": "S. Sudan", "Central African Republic": "Central African Rep.",
  "Congo - Kinshasa": "Dem. Rep. Congo", "Congo - Brazzaville": "Congo",
};
function toMapName(raw: string): string {
  // Desktop rows are ISO-2 codes; mobile rows are English names already.
  const name = raw.length === 2 ? (dispName?.of(raw) ?? raw) : raw;
  return MAP_NAME_ALIAS[name] ?? name;
}

function GeoSection({ d }: { d: NorthStar }) {
  const mobileC = d.platform.find((p) => p.platform_group === "mobile")?.users ?? 0;
  const desktopC = d.platform.find((p) => p.platform_group === "desktop")?.users ?? 0;
  const confirmed = Math.max(1, mobileC + desktopC);
  const mTotal = Math.max(1, d.mobileGeo.reduce((s, g) => s + g.users, 0));
  const dTotal = Math.max(1, d.desktopGeo.reduce((s, g) => s + g.users, 0));
  const est: Record<string, number> = {};
  for (const g of d.mobileGeo) {
    const n = toMapName(g.country);
    est[n] = (est[n] ?? 0) + (g.users / mTotal) * mobileC;
  }
  for (const g of d.desktopGeo) {
    const n = toMapName(g.country);
    est[n] = (est[n] ?? 0) + (g.users / dTotal) * desktopC;
  }
  const rounded: Record<string, number> = {};
  for (const k in est) rounded[k] = Math.round(est[k]);
  const top = Object.entries(rounded).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const topMax = Math.max(1, top[0]?.[1] ?? 1);
  return (
    <Section title="Where they are" aside={<span className="text-sm text-muted-foreground">estimated — exact location needs new tracking (see checklist)</span>}>
      <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
        <div className="flex flex-col gap-4">
          <Card className="gap-0 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Device split · exact</span>
              <span className="rounded-full border border-primary/25 bg-primary/8 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary/80">anon_token · device</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Desktop</div>
                <div className="text-2xl font-bold tabular-nums">{fmtNum(desktopC)}</div>
                <div className="text-xs text-muted-foreground">{Math.round((desktopC / confirmed) * 100)}% of Confirmed</div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Mobile</div>
                <div className="text-2xl font-bold tabular-nums">{fmtNum(mobileC)}</div>
                <div className="text-xs text-muted-foreground">{Math.round((mobileC / confirmed) * 100)}% of Confirmed</div>
              </div>
            </div>
            <div className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Striking: ~90% of all our users are on mobile, yet most web3 users are on desktop — crypto work happens at a keyboard.</div>
          </Card>
          <Card className="gap-0 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Top countries</span>
              <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-600">estimate</span>
            </div>
            <div className="mt-2 flex flex-col">
              {top.map(([name, v], i) => (
                <div key={name} className={"flex items-center gap-3 py-1.5" + (i > 0 ? " border-t" : "")}>
                  <span className="w-24 flex-none truncate text-sm">{name === "United States of America" ? "United States" : name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary/70" style={{ width: `${Math.max(3, (v / topMax) * 100)}%` }} />
                  </span>
                  <span className="w-12 flex-none text-right text-sm font-semibold tabular-nums">~{fmtNum(v)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <Card className="gap-0 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Estimated web3 users by country · 30 days</span>
            <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-600">estimate</span>
          </div>
          <div className="mt-3">
            <WorldMap values={rounded} unit="est. web3 users" />
          </div>
          <div className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Method: the desktop/mobile split of Confirmed is exact; each platform&apos;s country mix comes
            from our general user base (mobile: GA4 top markets · desktop: engagement pings). We assume
            web3 users spread across countries like their platform&apos;s average user — a fair first
            approximation, exact once location is added to the web3 tracking event (checklist #7).
          </div>
          <div className="mt-2 rounded-md bg-amber-500/8 px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
            <b className="text-amber-600">Read &quot;United States&quot; with care.</b> The US signal comes almost
            entirely from desktop, where crypto users routinely sit behind US VPNs (exchanges geo-block
            many countries) — location is measured by network address, so a VN user on a US VPN reads
            as US. Cross-check on the only exactly-measurable web3 cohort (active wallet accounts):
            US-labeled 66%, Vietnam 24% — same pattern. Treat &quot;US&quot; as &quot;US + VPN traffic, likely
            partly Asian&quot;. Mobile geography (SIM/app-based) is more trustworthy.
          </div>
        </Card>
      </div>
      <Note>
        Two decisions this view supports: where to localize web3 content and quests, and where NOT to —
        a country big in the general base but small here means distribution without web3 fit. Treat
        single-country reads below ~50 users as noise.
      </Note>
    </Section>
  );
}

const QWA_SPEC = {
  answers: "How many users did something with real stakes each week — created a wallet, made a first deposit, or swapped — verified by the quest system, not inferred from clicks.",
  notThis: "Not browsing curiosity. Not raw wallet-screen clicks — only quest completions with status=success. Each account counted once per week.",
  formula: "COUNT(DISTINCT user_id): complete_quest/claim_quest · status=success · task ∈ {create_keyless_wallet, first_deposit, first_swap, daily_send_swap, onboarding_swap}",
  source: "quest events · sources/herond_us/web3_ns_qwa.sql",
  caveats: "user_id ≠ anon_token: can't be crossed with browsing or retention until the ID systems are unified (see 'What must ship next' #2).",
};

export default function NorthStarPage() {
  const { data, error } = useWeb3NorthStar();
  if (error) return <main className="mx-auto max-w-[1180px] px-6 py-8"><ErrorCard error={error} /></main>;
  return (
    <main className="mx-auto flex max-w-[1180px] flex-col gap-10 px-6 py-8">
      <header>
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-6 bg-primary" /> North Star · Users that touch web3
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">North Star</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          One question, one number: <b className="text-foreground">how many of our users touch web3?</b>{" "}
          That total — <b className="text-foreground">Web3 Audience</b> — splits into{" "}
          <b className="text-foreground">Confirmed</b> (people we can prove it for) and{" "}
          <b className="text-foreground">Potential</b> (the opportunity on top). Every number on this
          page opens up to show exactly how it&apos;s counted. Unfamiliar word? See the glossary at the bottom.
        </p>
      </header>
      {!data ? <Skeleton className="h-64 w-full" /> : <>
        <Hero d={data} />
        <KeyFindings d={data} />
        <NestedLayers d={data} />
        <FunnelSection d={data} />
        <NsmZoom d={data} />
        <GeoSection d={data} />
        <QwaSection d={data} />
        <DomainsSection d={data} />
        <ConditionsPanel />
        <Glossary />
      </>}
    </main>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 max-w-3xl text-[12.5px] leading-relaxed text-muted-foreground">
      <span className="font-semibold text-foreground/70">How to read this · </span>{children}
    </p>
  );
}

function KeyFindings({ d }: { d: NorthStar }) {
  const h = d.headline;
  const potOnly = h.herond_only_30d + h.tier2_weighted_30d;
  const audPct = ((h.potential_30d / Math.max(1, h.mau_30d)) * 100).toFixed(1);
  const browsingPct = ((h.browsing_30d / Math.max(1, h.mau_30d)) * 100).toFixed(1);
  const desktopC = d.platform.find((p) => p.platform_group === "desktop")?.users ?? 0;
  const mobileC = d.platform.find((p) => p.platform_group === "mobile")?.users ?? 0;
  const desktopPct = Math.round((desktopC / Math.max(1, desktopC + mobileC)) * 100);
  const qwaLatest = d.qwa.length ? d.qwa[d.qwa.length - 1] : null;
  const findings = [
    {
      k: "audience", tone: "primary",
      head: `Web3 Audience = ${fmtNum(h.potential_30d)} (~${audPct}% of tracked users)`,
      body: `The North Star total splits into Confirmed ${fmtNum(h.nsm_30d)} (proven) + Potential ${fmtNum(potOnly)} (opportunity). One user never counts twice.`,
    },
    {
      k: "confirmed", tone: "primary",
      head: `Confirmed is ${fmtNum(h.nsm_30d)} users (${h.nsm_pct}%) — right on the industry norm`,
      body: "Browsers with a built-in wallet convert 1–3% of monthly users (Brave ≈1%). Our proven rate is normal — this is a floor: domain_view is still rolling out on browser 2.6.7+.",
    },
    {
      k: "herond", tone: "violet",
      head: `Most of the opportunity is already on our own site — ${fmtNum(h.herond_only_30d)} on herond.org`,
      body: "Potential isn't strangers to acquire: the bulk is herond.org visitors who haven't touched wider web3 yet. Growth = converting them, not buying traffic.",
    },
    {
      k: "desktop", tone: "neutral",
      head: `Web3 users are desktop-first (${desktopPct}% desktop) even though ~90% of all users are mobile`,
      body: "Crypto work happens at a keyboard. Web3 product and extension bets should weight desktop; localize by the estimated country map.",
    },
    {
      k: "qwa", tone: "emerald",
      head: `Quality is real: ~${fmtNum(qwaLatest?.verified ?? 0)} verified crypto actions/week, ${fmtNum(qwaLatest?.funded ?? 0)} funded`,
      body: "QWA (wallet / deposit / swap) is the earliest honest proof growth is genuine, not curiosity — tracked weekly per account.",
    },
    {
      k: "gap", tone: "amber",
      head: `The gap: 17–21% of Vietnamese own crypto, only ${browsingPct}% of our users browse crypto sites`,
      body: "Most crypto owners live in mobile CEX apps, not the browser. That gap is exactly the web2→web3 conversion the Potential number sizes.",
    },
  ] as const;
  const TONE: Record<string, string> = {
    primary: "border-primary/30 bg-primary/[0.04]", violet: "border-[#6633ff]/30 bg-[#6633ff]/[0.04]",
    emerald: "border-emerald-500/30 bg-emerald-500/[0.04]", amber: "border-amber-500/30 bg-amber-500/[0.05]",
    neutral: "border-border bg-muted/30",
  };
  const DOT: Record<string, string> = {
    primary: "bg-primary", violet: "bg-[#6633ff]", emerald: "bg-emerald-500", amber: "bg-amber-500", neutral: "bg-muted-foreground/50",
  };
  return (
    <Section title="Key findings" aside={<span className="text-sm text-muted-foreground">the 60-second version — every number below is explained in its section</span>}>
      <div className="grid gap-3 md:grid-cols-2">
        {findings.map((f, i) => (
          <div key={f.k} className={`flex gap-3 rounded-xl border p-4 ${TONE[f.tone]}`}>
            <span className="flex-none">
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white ${DOT[f.tone]}`}>{i + 1}</span>
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-snug">{f.head}</div>
              <div className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{f.body}</div>
            </div>
          </div>
        ))}
      </div>
      <Note>
        One sentence: <b className="text-foreground">we can prove {fmtNum(h.nsm_30d)} users touch web3 today ({h.nsm_pct}%, healthy for a browser wallet), and ~{fmtCompact(potOnly)} more are within reach — most of them already on herond.org.</b> The job is turning Potential into Confirmed, and QWA is how we check the growth is real.
      </Note>
    </Section>
  );
}

function Hero({ d }: { d: NorthStar }) {
  const h = d.headline;
  const trend = d.weekly.map((w) => ({
    ...w, label: w.week.slice(5), potential: w.herond_only + w.tier2_weighted,
  }));
  const potParts = [
    { key: "confirmed", label: "Confirmed", v: h.nsm_30d, color: "#3373f6", note: "proven, person by person" },
    { key: "herond", label: "On herond.org", v: h.herond_only_30d, color: "#6633ff", note: "visited our web3 site — counted in full" },
    { key: "estimated", label: "Estimated on mixed sites", v: h.tier2_weighted_30d, color: "#94a3b8", note: "statistical share of x.com, Discord… visitors" },
  ];
  const potTotal = Math.max(1, h.potential_30d);
  const potOnly = h.herond_only_30d + h.tier2_weighted_30d;
  const audPct = ((h.potential_30d / Math.max(1, h.mau_30d)) * 100).toFixed(1);
  return (
    <Section title="North Star" aside={<span className="text-sm text-muted-foreground">last 30 days · each user counted once</span>}>
      <div className="grid gap-4 md:grid-cols-3">
        <SpecCard big label="★ Web3 Audience" id="anon" spec={AUDIENCE_SPEC}
          value={fmtNum(h.potential_30d)}
          sub={`${audPct}% of ${fmtCompact(h.mau_30d)} tracked users · everyone who touches web3 = Confirmed + Potential`} />
        <SpecCard big label="Confirmed" id="anon" spec={CONFIRMED_SPEC}
          value={fmtNum(h.nsm_30d)}
          sub={`${h.nsm_pct}% of tracked users · visited a crypto site or used the wallet — proven for every single one`} />
        <SpecCard big label="Potential" id="anon" spec={POTENTIAL_SPEC}
          value={fmtNum(potOnly)}
          sub={`on top of Confirmed: ${fmtCompact(h.herond_only_30d)} on herond.org + ~${fmtCompact(h.tier2_weighted_30d)} estimated from mixed sites`} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">What Web3 Audience is made of</div>
          <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full">
            {potParts.map((p) => (
              <div key={p.key} style={{ width: `${(p.v / potTotal) * 100}%`, background: p.color }} />
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-1.5">
            {potParts.map((p) => (
              <div key={p.key} className="flex items-baseline gap-2 text-sm">
                <span className="h-2.5 w-2.5 flex-none translate-y-px rounded-full" style={{ background: p.color }} />
                <span className="w-44 flex-none">{p.label}</span>
                <span className="font-semibold tabular-nums">{fmtNum(p.v)}</span>
                <span className="text-xs text-muted-foreground">· {p.note}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Week by week · all three numbers</div>
          <ChartContainer config={{
            audience: { label: "Web3 Audience", color: "#6633ff" },
            nsm: { label: "Confirmed", color: "#3373f6" },
            potential: { label: "Potential", color: "#94a3b8" },
          }} className="mt-3 h-44 w-full">
            <LineChart data={trend} margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis width={40} tickFormatter={fmtCompact} tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Line dataKey="audience" stroke="var(--color-audience)" strokeWidth={2.2} dot={false} />
              <Line dataKey="nsm" stroke="var(--color-nsm)" strokeWidth={2} dot={false} />
              <Line dataKey="potential" stroke="var(--color-potential)" strokeWidth={1.6} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ChartContainer>
          <div className="mt-2 text-[11px] text-muted-foreground">Full weeks only (a week is smaller than the 30-day cards) · measuring started 2026-06-30, treat the first weeks as a warm-up. Potential is dashed — it&apos;s the estimated part.</div>
        </Card>
      </div>
      <Note>
        Web3 Audience is the North Star total — everyone who touches web3. Its two parts carry
        different confidence on purpose: Confirmed only moves when a real person does a real thing,
        so nobody can argue with it; Potential (~{fmtCompact(d.headline.herond_only_30d + d.headline.tier2_weighted_30d)} users)
        is the conversion opportunity sitting right next to it — and most of it is already standing
        on our own site. Grow the total by converting Potential into Confirmed.
      </Note>
    </Section>
  );
}

function NestedLayers({ d }: { d: NorthStar }) {
  const h = d.headline;
  const qwaLatest = d.qwa.length ? d.qwa[d.qwa.length - 1].verified : 0;
  const browsingPct = ((h.browsing_30d / Math.max(1, h.mau_30d)) * 100).toFixed(1);
  const rings = [
    { key: "audience", label: `★ Web3 Audience ${fmtNum(h.potential_30d)}`, cls: "border-dashed border-muted-foreground/40 bg-muted/20", note: "the North Star total — Confirmed + Potential (our site's visitors + estimates)" },
    { key: "confirmed", label: `Confirmed ${fmtNum(h.nsm_30d)}`, cls: "border-primary/50 bg-primary/5", note: "proven — visited a crypto site or used the wallet" },
    { key: "qwa", label: `Real actions ${fmtNum(qwaLatest)} last week`, cls: "border-emerald-500/50 bg-emerald-500/5", note: "created a wallet, deposited or swapped (QWA)" },
  ];
  return (
    <Section title="How the layers nest" aside={<span className="text-sm text-muted-foreground">ceiling ⊃ proven ⊃ acted</span>}>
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
          <div className="text-xs font-medium uppercase tracking-wider">Is our number good?</div>
          <p className="mt-2">Browsers with a built-in wallet typically get <b className="text-foreground">1–3% of monthly users</b> to actually use it (Brave ≈1%). Our verified rate ≈1.3% (Jul 2026 analysis) — normal.</p>
          <p className="mt-2"><b className="text-foreground">17–21%</b> of Vietnamese people own crypto, yet only {browsingPct}% of our users browse crypto sites. Most crypto owners live in exchange apps, not the browser — that gap is exactly the opportunity the Potential number describes.</p>
        </Card>
      </div>
      <Note>
        The three layers are deliberately different kinds of truth: Potential sizes the market, Confirmed
        is the North Star we grow, and Real actions is the quality check proving the growth is real. If
        Confirmed grows but Real actions doesn&apos;t, we&apos;re attracting lookers, not users.
      </Note>
    </Section>
  );
}

// Plain names + one-line meaning for each funnel step. The technical label from the
// data (and its ID system) still shows in the small print of each row.
const LAYER_PLAIN: Record<string, { name: string; meaning: string }> = {
  mau: { name: "Everyone active on the browser", meaning: "all users we can measure this month — the pool everything below comes from" },
  exposed: { name: "Saw a web3 doorway", meaning: "met a web3 surface we control (new-tab banner, points site) — not yet measurable per user" },
  nsm: { name: "★ Touched web3 — Confirmed", meaning: "visited a crypto site or used the wallet — the North Star" },
  wallet_active: { name: "Has an active wallet", meaning: "used the built-in wallet in the last 30 days — counted by account, not browser" },
  qwa: { name: "Did a real crypto action", meaning: "created wallet, deposited, or swapped — money involved (QWA)" },
  retained_qwa: { name: "Came back and did it again", meaning: "the users who make the number durable — not measurable until IDs are unified" },
};

const LAYER_FEATURES: Record<string, string[]> = {
  mau: [], exposed: ["New-tab banner", "points.herond.org"],
  nsm: ["Quest destinations → crypto sites", "Tier-2 nurture pool"],
  wallet_active: ["Wallet onboarding funnel"],
  qwa: ["Deposit quest", "Swap quests"],
  retained_qwa: ["Check-in streak", "Leaderboard", "Lucky spin"],
};

const CAT_COLORS = ["#3373f6", "#6633ff", "#16c784", "#f59e0b", "#0094c7", "#e0264f", "#a855f7"];

function FunnelSection({ d }: { d: NorthStar }) {
  const live = d.funnel.filter((r) => r.users != null);
  return (
    <Section title="The journey" aside={<span className="text-sm text-muted-foreground">read top to bottom — the biggest drop is where the work is</span>}>
      <Card className="gap-0 p-2">
        {d.funnel.map((r, i) => {
          const prevLive = [...d.funnel.slice(0, i)].reverse().find((p) => p.users != null);
          const conv = r.users != null && prevLive?.users ? Math.round((r.users / prevLive.users) * 1000) / 10 : null;
          const width = r.users != null && live[0]?.users ? Math.max(8, (r.users / live[0].users) * 100) : 8;
          const plain = LAYER_PLAIN[r.layer_key];
          return (
            <div key={r.layer_key} className={"flex items-center gap-4 px-3 py-3" + (i > 0 ? " border-t" : "")}>
              <span className="w-6 flex-none text-xs font-bold text-muted-foreground">L{r.layer_order}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className={"text-sm font-medium" + (r.layer_key === "nsm" ? " text-primary" : "")}>{plain?.name ?? r.label}</span>
                  <span className="rounded-full bg-muted px-1.5 py-px text-[9px] font-semibold uppercase text-muted-foreground">{r.id_system}</span>
                  {r.status === "pending" && <span className="rounded-full bg-amber-500/12 px-1.5 py-px text-[9px] font-bold uppercase text-amber-600">not measurable yet</span>}
                </div>
                {plain && <div className="mt-0.5 text-[11px] text-muted-foreground">{plain.meaning}</div>}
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
                    ? <div className="text-[11px] tabular-nums text-muted-foreground">overlaps L{prevLive!.layer_order}</div>
                    : <div className="text-[11px] tabular-nums text-muted-foreground">{conv}% of L{prevLive!.layer_order}</div>
                )}
              </div>
            </div>
          );
        })}
      </Card>
      <Note>
        Each step names the product features that push users across it — so &quot;grow the North Star&quot;
        turns into concrete work: the step with the worst percentage is the bottleneck. One honest quirk:
        L4 counts by <b>account</b> while L3 counts by <b>browser</b>, and most wallet activity can&apos;t be
        tied back to a browser yet — so L4 can slightly exceed L3 until the ID systems are unified
        (checklist #2). The L4→L5 edge is the one to work: of everyone using the wallet, how many do a
        real money action.
      </Note>
    </Section>
  );
}

function NsmZoom({ d }: { d: NorthStar }) {
  const h = d.headline;
  const parts = [
    { key: "browsing_only", label: "Only browsed crypto sites", v: h.browsing_only_30d },
    { key: "both", label: "Browsed + used wallet", v: h.both_30d },
    { key: "wallet_only", label: "Only used the wallet", v: h.wallet_only_30d },
  ];
  const total = Math.max(1, h.nsm_30d);
  const catTotal = Math.max(1, d.category.reduce((s, c) => s + c.anons, 0));
  // Growth accounting needs >=2 COMPLETE calendar months (in-progress month excluded —
  // matches the contract in web3_ns_flow.sql). Gate on completed months, not row count.
  const currentMonth = new Date().toISOString().slice(0, 7);
  const completeFlow = d.flow.filter((m) => m.month.slice(0, 7) < currentMonth);
  const flowReady = completeFlow.length >= 2;
  return (
    <Section title="Inside the Confirmed number" aside={<span className="text-sm text-muted-foreground">who they are, what they visit</span>}>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">What they did · last 30 days</div>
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
          <div className="mt-3 text-[11px] leading-relaxed text-muted-foreground">The wallet slice is an undercount today — most wallet events can&apos;t be tied back to a browser yet. It grows as tracking improves.</div>
        </Card>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">What kind of crypto they browse · 30 days</div>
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
          <div className="mt-3 text-[11px] text-muted-foreground">Same users as the Confirmed number (tier-1 list only); one user can appear in several categories. Herond&apos;s own sites are not tier-1, so they don&apos;t appear here.</div>
        </Card>
      </div>
      <Card className={"mt-4 gap-0 p-5" + (flowReady ? "" : " border-dashed")}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">How the number moves · monthly · new / returning / recovered / lost</span>
          {!flowReady && <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-600">opens ~09/2026 · needs 2 full months of history</span>}
        </div>
        {flowReady ? (
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
            {(() => { const m = completeFlow[completeFlow.length - 1]; return [
              { l: "Confirmed", v: m.nsm }, { l: "New", v: m.new_users }, { l: "Returning", v: m.retained },
              { l: "Recovered", v: m.resurrected }, { l: "Lost (prev)", v: -m.churned_prev },
            ].map((x) => (
              <div key={x.l}>
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{x.l}</div>
                <div className={"text-xl font-bold tabular-nums" + (x.v < 0 ? " text-red-500" : "")}>{x.v < 0 ? `−${fmtNum(-x.v)}` : fmtNum(x.v)}</div>
              </div>
            )); })()}
          </div>
        ) : (
          <div className="mt-2 text-sm text-muted-foreground">Every month the number = last month + new users + recovered users − lost users. Measuring only started 2026-06-30, so the first honest month-over-month comparison arrives when August closes.</div>
        )}
      </Card>
      <Note>
        The split matters because the three groups need different work: &quot;only browsed&quot; users need a
        reason to open the wallet, &quot;only wallet&quot; users need content worth browsing, and the categories
        chart tells us which crypto topics to build quests and content around.
      </Note>
    </Section>
  );
}

function QwaSection({ d }: { d: NorthStar }) {
  const trend = d.qwa.map((w) => ({ ...w, label: w.week.slice(5) }));
  return (
    <Section title="Real actions — the quality core" aside={<span className="text-sm text-muted-foreground">QWA = Retained × Web3 Conversion (Leadership Decision #1)</span>}>
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col gap-4">
          <SpecCard label="Did a real crypto action · weekly" id="user_id" spec={QWA_SPEC}
            value={fmtNum(trend[trend.length - 1]?.verified ?? 0)}
            sub={`of which ${fmtNum(trend[trend.length - 1]?.funded ?? 0)} put money in (deposit or swap) · latest full week`} />
          <SpecCard label="Came back and acted again" id="user_id" status="pending"
            value="—" sub="Not measurable yet: browsing and actions live in two separate ID systems — see 'What must ship next' #2."
            spec={{ answers: "Of the users who did a real action, how many return and act again — the 'Retained' half of the leadership formula.",
              notThis: "Not general browser retention — retention of verified web3 actors specifically.",
              formula: "QWA users in week W with a success action in W+1 (D7) / W+4 (D30)",
              source: "PENDING · needs anon_token↔user_id unification (tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §3)" }} />
        </div>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Acted vs put money in · weekly</div>
          <ChartContainer config={{ verified: { label: "Did any action", color: "#3373f6" }, funded: { label: "Put money in", color: "#16c784" } }} className="mt-3 h-48 w-full">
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
      <Note>
        Browsing can be curiosity; these users did something with stakes. We track it weekly because it&apos;s
        the earliest honest signal that North Star growth is real — and the gap between the two lines
        (acted vs funded) shows how many stop at the free step.
      </Note>
    </Section>
  );
}

function DomainsSection({ d }: { d: NorthStar }) {
  const topDomainMax = Math.max(1, d.topDomains[0]?.users ?? 1);
  const t2Max = Math.max(1, ...TIER2_COVISIT.map((t) => t.pct));
  return (
    <Section title="The web3 map we track" aside={<span className="text-sm text-muted-foreground">which sites count as web3, and how we decided</span>}>
      <Card className="gap-0 p-5">
        <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground md:grid-cols-3">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider">Tier-1 · {WHITELIST.total} sites — clearly crypto</div>
            <p className="mt-1.5">Exchanges, DeFi, wallets, NFT markets, airdrop/quest platforms, crypto news. Visiting <b className="text-foreground">any one of them once</b> makes a user Confirmed — no guessing needed. {WHITELIST.curated} were hand-picked; {WHITELIST.keyword} matched by obvious name keywords (&quot;crypto&quot;, &quot;faucet&quot;…) and get spot-checked on review.</p>
          </div>
          <div>
            <div className="text-xs font-medium uppercase tracking-wider">Tier-2 · {TIER2_COVISIT.length} sites — mixed content</div>
            <p className="mt-1.5">X, Discord, YouTube… have crypto content but mostly aren&apos;t. Visiting them proves nothing, so they <b className="text-foreground">never count into Confirmed</b> — instead we measure how crypto-heavy each site&apos;s audience actually is (right table) and use it only for the Potential estimate.</p>
          </div>
          <div>
            <div className="text-xs font-medium uppercase tracking-wider">Everything else · ~107k sites</div>
            <p className="mt-1.5">Counted as not web3. The full list and the classification script live in <code className="text-xs">reports/web3-audience/</code>, so anyone can re-run and challenge the split. The list is reviewed monthly.</p>
          </div>
        </div>
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Top crypto sites our users visit · 30 days · live</div>
          <div className="mt-3 flex flex-col">
            {d.topDomains.slice(0, 12).map((t, i) => (
              <div key={t.domain} className={"flex items-center gap-3 py-1.5" + (i > 0 ? " border-t" : "")}>
                <span className="w-40 flex-none truncate text-sm">{t.domain}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary/70" style={{ width: `${Math.max(2, (t.users / topDomainMax) * 100)}%` }} />
                </span>
                <span className="w-12 flex-none text-right text-sm font-semibold tabular-nums">{fmtNum(t.users)}</span>
                <span className="w-16 flex-none text-right text-[11px] tabular-nums text-muted-foreground">{fmtNum(t.views)} visits</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Price-checking sites (TradingView, CoinMarketCap) and big exchanges lead — our web3 users are primarily traders keeping an eye on the market.</div>
        </Card>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Mixed sites · measured crypto share of their visitors</div>
          <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Logic: of everyone who visits site X, what % <i>also</i> visits a real crypto site? Average
            across all users is {TIER2_BASELINE_PCT}% — a site far above that clearly carries crypto content.
          </div>
          <div className="mt-2 flex max-h-72 flex-col overflow-y-auto pr-1">
            {TIER2_COVISIT.map((t, i) => (
              <div key={t.domain} className={"flex items-center gap-3 py-1.5" + (i > 0 ? " border-t" : "")}>
                <span className="w-36 flex-none truncate text-sm">{t.domain}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className={"block h-full rounded-full " + (t.pct >= 20 ? "bg-emerald-500/80" : t.pct >= 5 ? "bg-amber-500/70" : "bg-muted-foreground/30")} style={{ width: `${Math.max(2, (t.pct / t2Max) * 100)}%` }} />
                </span>
                <span className="w-12 flex-none text-right text-sm font-semibold tabular-nums">{t.pct}%</span>
                <span className="w-16 flex-none text-right text-[11px] tabular-nums text-muted-foreground">{fmtCompact(t.users)} users</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Measured from our own data (Jun–Jul 2026), refreshed monthly — not guesses. google.com sits at baseline, so it adds ~nothing; investing.com&apos;s visitors are 73% crypto people.</div>
        </Card>
      </div>
      <Note>
        This section exists so the North Star can be challenged: the whole number rests on &quot;which sites
        count as web3&quot;. Tier-1 is deterministic and auditable; tier-2 shares are measured, not assumed;
        and anything not proven stays out of Confirmed. If you disagree with a site&apos;s tier, the list is
        one CSV edit away.
      </Note>
    </Section>
  );
}

const CONDITIONS = [
  { name: "Only send tracking for allowlisted sites (+ tier tag)", status: "ticketed", unlocks: "Data quality + user privacy (P1)", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §1" },
  { name: "One ID across browsing, quests and wallet events", status: "pending", unlocks: "'Came back and acted again' · exact wallet counting · step L2", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §3" },
  { name: "Detect extension wallets (MetaMask, Phantom…)", status: "pending", unlocks: "Wallet side of the definition becomes complete (part b2)", ref: "new browser event — match installed extension IDs" },
  { name: "Report subdomains for our own sites", status: "pending", unlocks: "Measure points.herond.org as its own web3 doorway (step L2)", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §2" },
  { name: "Revive or retire the web3_rpc_detected signal", status: "broken", unlocks: "A web3 signal that doesn't depend on the site list", ref: "dead since 2026-06-11 · tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md" },
  { name: "Fix the self-firing deposit event", status: "broken", unlocks: "Trustworthy wallet→action step", ref: "click_portfolio_deposit_modal_receive_button · tickets §5" },
  { name: "Location (GeoIP country + VPN flag) on the web3 tracking event", status: "pending", unlocks: "Exact geography of Confirmed users — today's map is an estimate, and 'US' is VPN-distorted", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §6 — country (ISO-2) + ip_type residential/datacenter_or_vpn" },
] as const;

const COND_STYLE: Record<string, string> = {
  ticketed: "bg-primary/10 text-primary", pending: "bg-amber-500/12 text-amber-600", broken: "bg-red-500/10 text-red-600",
};

function ConditionsPanel() {
  return (
    <Section title="What must ship next" aside={<span className="text-sm text-muted-foreground">the checklist that makes the North Star fully measurable</span>}>
      <Card className="gap-0 overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-[10.5px] uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5 text-left font-semibold">Condition</th>
              <th className="px-4 py-2.5 text-left font-semibold">Status</th>
              <th className="px-4 py-2.5 text-left font-semibold">What it unlocks</th>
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
      <Note>
        Grey parts of this page (&quot;not measurable yet&quot;) all trace back to a row in this table. It&apos;s the
        contract between this dashboard and the browser team: ship the row, and the metric lights up.
      </Note>
    </Section>
  );
}

const GLOSSARY: { term: string; plain: string }[] = [
  { term: "User", plain: "One browser profile, tracked as an anonymous token (anon_token). One person using two devices counts as two — we accept that for simplicity and say 'user' throughout." },
  { term: "Web3 Audience", plain: "The North Star total: everyone who touches web3 = Confirmed + Potential. Shown with its % of tracked users." },
  { term: "Confirmed", plain: "Users we can individually prove touched web3 in the last 30 days: visited a tier-1 crypto site or used the built-in wallet." },
  { term: "Potential", plain: "The opportunity on top of Confirmed: everyone on herond.org who hasn't touched wider web3 yet (counted 100% — it's our web3 product) + a statistical estimate from mixed sites. Not proof; labeled estimate." },
  { term: "MAU / WAU", plain: "Monthly / Weekly Active Users — how many users were active in a month / an ISO week (Mon–Sun)." },
  { term: "QWA", plain: "Qualified Web3 Action — created a wallet, made a first deposit, or swapped; verified by the quest system. Leadership formula: QWA = Retained × Web3 Conversion." },
  { term: "Funded", plain: "The subset of QWA that put actual money in: deposit or swap." },
  { term: "Tier-1 / Tier-2", plain: "Tier-1 = sites that are clearly crypto (visiting one = proof). Tier-2 = mixed sites (X, Discord…) that only contribute statistically to Potential." },
  { term: "Co-visitation", plain: "How we measure a mixed site's crypto share: of its visitors, the % who also visit a real crypto site. Baseline across everyone is 2.1%." },
  { term: "anon_token / user_id", plain: "Our two ID systems: anon_token identifies a browser (used for browsing + North Star), user_id identifies a logged-in account (used for wallet actions). They can't be joined yet — every card shows which one it uses." },
  { term: "D7 / D30", plain: "Did the user come back 7 / 30 days later? Standard retention checkpoints." },
  { term: "Floor / ceiling", plain: "A floor is a number we know undercounts (tracking gaps); a ceiling overcounts by design (estimates included). We label both instead of pretending they're exact." },
];

function Glossary() {
  return (
    <Section title="Glossary" aside={<span className="text-sm text-muted-foreground">every abbreviation on this page, in plain words</span>}>
      <Card className="gap-0 p-5">
        <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {GLOSSARY.map((g) => (
            <div key={g.term} className="text-sm leading-relaxed">
              <dt className="font-semibold">{g.term}</dt>
              <dd className="text-muted-foreground">{g.plain}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </Section>
  );
}
