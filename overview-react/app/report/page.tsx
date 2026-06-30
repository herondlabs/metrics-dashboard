"use client";

import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { pivotSeries } from "@/lib/data";
import { useOverview } from "@/lib/use-overview";
import { ErrorCard, Section, fmtCompact, fmtNum, fmtPct, fmtPct0, fmtPctRaw, fmtUsd } from "@/components/dash";

const OS = ["Windows", "macOS", "Android", "iOS"] as const;
const APRIL = "2026-04";

// Competitor D7 retention — Google Play, Apr 2026 (third-party estimate). Chrome is the
// pre-installed Android default, so structurally inflated.
const COMP_D7 = [
  { name: "Chrome*", d7: 0.678 },
  { name: "Brave", d7: 0.385 },
  { name: "Cốc Cốc", d7: 0.324 },
  { name: "Firefox", d7: 0.277 },
  { name: "Edge", d7: 0.187 },
  { name: "Industry avg", d7: 0.11 },
];

function Insight({ title, metric, tone, children }: { title: string; metric?: string; tone?: string; children: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {metric && <span className={cn("shrink-0 text-base font-bold tabular-nums", tone)}>{metric}</span>}
      </div>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </Card>
  );
}

function Actions({ cols }: { cols: { tone: string; head: string; items: string[] }[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {cols.map((col) => (
        <Card key={col.head} className="p-5">
          <h3 className={cn("mb-3 text-sm font-semibold", col.tone)}>{col.head}</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">{col.items.map((it) => <li key={it} className="border-b pb-2 last:border-0 last:pb-0">{it}</li>)}</ul>
        </Card>
      ))}
    </div>
  );
}

export default function ReportPage() {
  const { data, error } = useOverview();
  if (error) return <ErrorCard error={error} />;

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      <header className="border-b py-8">
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-5 rounded bg-primary" /> Herond Analytics · Internal
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Report</h1>
            <p className="mt-2 max-w-[62ch] text-muted-foreground">What the numbers mean, what they say, and what to do — Browser first, then Wallet. Figures are computed live; read alongside the Browser Pulse and Wallet tabs.</p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.pulse.data_as_of}</Badge>}
        </div>
      </header>

      {!data ? (
        <div className="mt-8 grid gap-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}</div>
      ) : (() => {
        // ---- Browser ----
        const fl = data.wauFlowWeekly.at(-1) ?? { retained: 0, churned: 0, resurrected: 0, new_active: 0, period: "" };
        const wau = fl.retained + fl.new_active + fl.resurrected;
        const acq = fl.new_active + fl.resurrected;
        const net = acq - fl.churned;
        const wk = pivotSeries(data.weekly).data.at(-1) ?? {};
        const wkVal = (o: string) => Number((wk as Record<string, number>)[o] || 0);
        const wkTotal = OS.reduce((s, o) => s + wkVal(o), 0) || 1;
        const androidShareWau = wkVal("Android") / wkTotal;
        const stick = OS.map((o) => {
          const w = wkVal(o);
          const d = Number((data.dauOs as unknown as Record<string, number>)[o] || 0);
          return { os: o, stick: w ? d / w : 0 };
        }).sort((a, b) => b.stick - a.stick);
        const androidStick = stick.find((s) => s.os === "Android")?.stick ?? 0;
        const retMap = new Map(data.retOs.map((r) => [r.platform, r]));
        const d7Of = (o: string) => { const r = retMap.get(o); return r && r.cohort ? r.d7r / r.cohort : 0; };
        const androidD7 = d7Of("Android");
        const retData = [...COMP_D7, { name: "Herond", d7: androidD7 }].sort((a, b) => b.d7 - a.d7);
        const dlTot = (r?: { Android: number; iOS: number; Desktop: number }) => (r ? r.Android + r.iOS + r.Desktop : 0);
        const dlNow = data.downloads.at(-1);
        const dlPrev = data.downloads.at(-2);
        const dlMom = dlTot(dlPrev) ? dlTot(dlNow) / dlTot(dlPrev) - 1 : 0;
        const androidDlShare = dlTot(dlNow) ? (dlNow?.Android ?? 0) / dlTot(dlNow) : 0;
        const worstVer = [...data.crashVersions].filter((v) => v.au >= 5000).sort((a, b) => a.cf - b.cf)[0];
        const iosVer = data.crashVersions.find((v) => v.app_version === worstVer?.app_version && v.platform === "iOS");
        const topMarkets = data.markets.slice(0, 2);

        // ---- Wallet (drop April for live rates) ----
        const wClean = <T extends { period: string }>(r: T[]) => r.filter((p) => p.period !== APRIL);
        const wMau = wClean(data.walletMauMonthly).at(-1)?.mau ?? 0;
        const wMtu = wClean(data.walletMtu).at(-1)?.active_wallets ?? 0;
        const txRate = wMau ? wMtu / wMau : 0;
        const lifeCreated = data.walletBackup.reduce((s, r) => s + r.created, 0);
        const lifeBacked = data.walletBackup.reduce((s, r) => s + r.backed_up, 0);
        const lifeBackup = lifeCreated ? lifeBacked / lifeCreated : 0;
        const monBackup = wClean(data.walletBackup).at(-1)?.backup_pct ?? 0;
        const swapNow = data.walletSwap.at(-1)?.success_rate ?? 0;
        const steps = data.funnel;
        let leak = { from: "", to: "", drop: 0 };
        for (let i = 1; i < steps.length; i++) { const d = steps[i - 1].unique_users ? 1 - steps[i].unique_users / steps[i - 1].unique_users : 0; if (d > leak.drop) leak = { from: steps[i - 1].step_label, to: steps[i].step_label, drop: d }; }
        const chainTotal = data.chain.reduce((s, c) => s + c.volume_usd, 0) || 1;
        const topChain = data.chain[0];
        const typeTotal = data.walletTypeMix.reduce((s, t) => s + t.signing_events, 0) || 1;
        const keyless = data.walletTypeMix[0];
        const surf = data.walletPlatform.reduce((m, p) => { m[p.surface] = (m[p.surface] ?? 0) + p.users; return m; }, {} as Record<string, number>);
        const surfTotal = Object.values(surf).reduce((s, u) => s + u, 0) || 1;

        return (
          <>
            {/* ===================== BROWSER ===================== */}
            <Section title="Browser Pulse — the story" aside={<span className="text-sm text-muted-foreground">read top to bottom</span>}>
              <Card className="border-l-4 border-l-primary p-5">
                <p className="text-sm leading-relaxed">
                  Herond Browser <strong>acquires well but doesn&rsquo;t retain</strong>. WAU sits at <strong>{fmtNum(wau)}</strong>, but it&rsquo;s a leaky bucket: this week {fmtNum(acq)} users were added (new + resurrected) while <strong>{fmtNum(fl.churned)} churned</strong> → net <strong className={net >= 0 ? "text-emerald-600" : "text-red-600"}>{net >= 0 ? "+" : "−"}{fmtNum(Math.abs(net))}</strong>. The product is <strong>~{fmtPct0(androidShareWau)} Android</strong>. The clearest problem is retention: <strong>D7 ≈ {fmtPctRaw(androidD7 * 100)}</strong>, far below every competitor. Acquisition is cooling, one Android release is crashing, and two core signals (desktop engaged-time, desktop crashes) aren&rsquo;t trustworthy yet.
                </p>
              </Card>

              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <Insight title="Growth & churn (WAU flow)" metric={`net ${net >= 0 ? "+" : "−"}${fmtNum(Math.abs(net))}`} tone={net >= 0 ? "text-emerald-600" : "text-red-600"}>
                  <p>WAU decomposes into Retained <strong>{fmtNum(fl.retained)}</strong> + New <strong>{fmtNum(fl.new_active)}</strong> + Resurrected <strong>{fmtNum(fl.resurrected)}</strong>, against Churned <strong>{fmtNum(fl.churned)}</strong>.</p>
                  <p><strong>Insight:</strong> almost half the base turns over every week. Churn ({fmtNum(fl.churned)}) outruns acquisition ({fmtNum(acq)}) — you&rsquo;re refilling a leaky bucket, so adding installs won&rsquo;t move the total until retention improves.</p>
                </Insight>
                <Insight title="Stickiness — depth of use" metric={`${stick[0]?.os} ${fmtPct0(stick[0]?.stick ?? 0)}`}>
                  <p>Days-per-week each platform&rsquo;s users return (DAU/WAU): {stick.map((s) => `${s.os} ${fmtPct0(s.stick)}`).join(" · ")}.</p>
                  <p><strong>Insight:</strong> mobile is far stickier than desktop — Android users return ~{(androidStick * 7).toFixed(1)} days/week, Windows the fewest. Desktop is occasional/light use.</p>
                </Insight>
              </div>

              <Card className="mt-4 p-5">
                <h3 className="mb-1 text-sm font-semibold">Retention vs competitors — the core problem</h3>
                <p className="mb-3 text-xs text-muted-foreground">D7 retention · Android · Google Play, Apr 2026 (third-party est.). Chrome* = pre-installed default.</p>
                <ChartContainer config={{ d7: { label: "D7", color: "var(--primary)" } }} className="h-[300px] w-full">
                  <BarChart data={retData} layout="vertical" margin={{ left: 8, right: 48 }}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" domain={[0, 0.7]} tickFormatter={(v) => fmtPct0(v as number)} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="name" width={90} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                    <ChartTooltip content={<ChartTooltipContent formatter={(v) => fmtPct0(Number(v))} />} />
                    <Bar dataKey="d7" radius={4}>
                      {retData.map((r) => <Cell key={r.name} fill={r.name === "Herond" ? "#ef4444" : "#cbd5e1"} />)}
                      <LabelList dataKey="d7" position="right" formatter={(v) => (v == null ? "" : fmtPct0(Number(v)))} fontSize={11} className="fill-muted-foreground" />
                    </Bar>
                  </BarChart>
                </ChartContainer>
                <p className="mt-2 text-sm text-muted-foreground"><strong>Insight:</strong> Herond keeps <strong className="text-red-600">{fmtPct0(androidD7)}</strong> of new users at day 7 — below even the generic-app average (~11%) and ~5× worse than Brave (39%). D1 is respectable (~21%), so the leak is <strong>week-1 activation → habit</strong>, not the first impression.</p>
              </Card>

              <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <Insight title="Acquisition (downloads)" metric={`${fmtNum(dlTot(dlNow))}/mo`} tone={dlMom >= 0 ? "text-emerald-600" : "text-red-600"}>
                  <p>Monthly installs, {dlMom >= 0 ? "▲" : "▼"} {fmtPct0(Math.abs(dlMom))} MoM, <strong>{fmtPct0(androidDlShare)} Android</strong>.</p>
                  <p><strong>Insight:</strong> cooling off the Feb peak (~83K → ~{fmtCompact(dlTot(dlNow))}/mo); the decline is almost entirely the Android channel. iOS &amp; desktop are tiny but steady.</p>
                </Insight>
                <Insight title="Stability" metric={worstVer ? `${fmtPct(worstVer.cf)}` : "—"} tone="text-amber-600">
                  <p>Android crash-free {fmtPct(data.crash.android_cf)} · iOS {fmtPct(data.crash.ios_cf)}.</p>
                  {worstVer && <p><strong>Insight:</strong> <strong>v{worstVer.app_version} on {worstVer.platform}</strong> is only {fmtPct(worstVer.cf)} crash-free{iosVer ? <> while the same version on iOS is {fmtPct(iosVer.cf)}</> : ""} — an <strong>Android-specific regression</strong>, not cross-platform. Windows/macOS crashes aren&rsquo;t tracked yet.</p>}
                </Insight>
                <Insight title="Markets" metric={topMarkets[0]?.country ?? "—"}>
                  <p>Top: {topMarkets.map((m) => `${m.country} ${fmtCompact(m.wau)}`).join(" · ")}. Indonesia + India ≈ 40% of reach.</p>
                  <p><strong>Insight:</strong> concentrated and flat-to-shrinking WoW — a reactivation lever, not just acquisition.</p>
                </Insight>
              </div>

              <Card className="mt-4 border-l-4 border-l-amber-500 bg-amber-500/5 p-5">
                <h3 className="text-sm font-semibold">⚠ Data-quality caveats (don&rsquo;t over-read)</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                  <li><strong>Engaged Attention</strong> is mobile-only — desktop <code>engagement_time_msec</code> is a cumulative counter (over-counts ~100×), so it was excluded. <em>tickets/ENGAGEMENT_TIME_MSEC_FIX.md</em></li>
                  <li><strong>Desktop crashes</strong> (Windows/macOS) aren&rsquo;t instrumented. <em>tickets/DESKTOP_CRASH_TRACKING.md</em></li>
                  <li><strong>April-2026</strong> was a desktop bot spike — excluded from weekly views, toggle on monthly. The Windows &ldquo;WAU up but stickiness lowest&rdquo; is real shallow usage (53% of Windows users active 1 day), not bots.</li>
                </ul>
              </Card>
            </Section>

            <Section title="Browser — what to do next">
              <Actions cols={[
                { tone: "text-red-600", head: "🔴 Fix first", items: [worstVer ? `Hotfix v${worstVer.app_version} on Android (${fmtPct(worstVer.cf)} crash-free, Android-only)` : "Hotfix the worst Android release", `D7 retention ${fmtPct0(androidD7)} — far below Brave 39% / Edge 19%; fix week-1 activation`, "Desktop engagement_time_msec over-counts ~100× — ENGAGEMENT_TIME_MSEC_FIX.md"] },
                { tone: "text-amber-600", head: "🟡 Invest in", items: ["Retain new Android users — high acquisition, fast week-1 drop-off", "Stabilize desktop device_id — churn/refill inflates new & resurrected", "Turn on Windows/macOS crash tracking — DESKTOP_CRASH_TRACKING.md"] },
                { tone: "text-emerald-600", head: "🟢 Protect", items: [`Resurrection engine (~${fmtCompact(fl.resurrected)}/wk return)`, `iOS crash-free (${fmtPct(data.crash.ios_cf)})`, "Engaged attention (mobile)"] },
              ]} />
            </Section>

            {/* ===================== WALLET ===================== */}
            <Section title="Wallet — the story" aside={<span className="text-sm text-muted-foreground">an in-browser feature</span>}>
              <Card className="border-l-4 border-l-primary p-5">
                <p className="text-sm leading-relaxed">
                  The wallet has a <strong>severe activation gap</strong>: of <strong>{fmtNum(wMau)}</strong> monthly-active wallets, only <strong className="text-red-600">~{fmtNum(wMtu)} ({fmtPct(txRate)})</strong> actually transact. People open it and never use it. Safety is worse — lifetime recovery-code backup is <strong className="text-red-600">{(lifeBackup * 100).toFixed(2)}%</strong> (dragged by April bot wallets; organic recent ~{fmtPctRaw(monBackup)}). Creation leaks at <strong>{leak.from} → {leak.to} (−{fmtPct0(leak.drop)})</strong>, swaps are <strong>{fmtPctRaw(swapNow)}</strong> success and <strong>{fmtPct0(topChain ? topChain.volume_usd / chainTotal : 0)} concentrated on {topChain?.chain_name}</strong>. The money + safety layers (funding, fee revenue, scam blocks) aren&rsquo;t instrumented yet.
                </p>
              </Card>

              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <Insight title="Activation gap (the headline)" metric={fmtPct(txRate)} tone="text-red-600">
                  <p>Transacting wallets ÷ active wallets = <strong>{fmtNum(wMtu)} / {fmtNum(wMau)}</strong>.</p>
                  <p><strong>Insight:</strong> &lt;1% of wallet users transact. A created-but-never-transacting wallet is a dead signup — the funnel below shows where they fall out.</p>
                </Insight>
                <Insight title="Safety — recovery backup" metric={`${(lifeBackup * 100).toFixed(2)}%`} tone="text-red-600">
                  <p>Lifetime: <strong>{fmtNum(lifeBacked)}</strong> of <strong>{fmtNum(lifeCreated)}</strong> wallets saved a recovery code. Recent organic months ~{fmtPctRaw(monBackup)}.</p>
                  <p><strong>Insight:</strong> the 0.x% lifetime figure is dominated by the April bot/airdrop wallets that never backed up; even the organic ~{fmtPctRaw(monBackup)} means most users risk an unrecoverable wallet.</p>
                </Insight>
                <Insight title="Creation funnel leak" metric={`−${fmtPct0(leak.drop)}`} tone="text-amber-600">
                  <p>Biggest single drop: <strong>{leak.from} → {leak.to}</strong>.</p>
                  <p><strong>Insight:</strong> nearly half of finishers are lost at one step — the highest-leverage fix in onboarding.</p>
                </Insight>
                <Insight title="Swaps & chain risk" metric={fmtPctRaw(swapNow)} tone={swapNow >= 80 ? "text-emerald-600" : "text-amber-600"}>
                  <p>Swap success {fmtPctRaw(swapNow)} (target ≥ 80%). <strong>{fmtPct0(topChain ? topChain.volume_usd / chainTotal : 0)}</strong> of volume on {topChain?.chain_name}.</p>
                  <p><strong>Insight:</strong> reliability is sliding below target, and volume is single-chain concentrated — both are risks.</p>
                </Insight>
              </div>

              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Wallet type &amp; surface <span className="font-normal text-muted-foreground">· lifetime</span></h3>
                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Signing by wallet type</p>
                    {data.walletTypeMix.map((t) => (
                      <div key={t.wallet_tag_label} className="flex items-center gap-3 py-1.5 text-sm">
                        <span className="w-24 shrink-0">{t.wallet_tag_label}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(t.signing_events / typeTotal) * 100}%` }} /></div>
                        <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground">{fmtPct0(t.signing_events / typeTotal)}</span>
                      </div>
                    ))}
                    <p className="mt-2 text-xs text-muted-foreground"><strong>Keyless dominates ({fmtPct0((keyless?.signing_events ?? 0) / typeTotal)})</strong> — seed-phrase &amp; private-key are a thin minority.</p>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Accounts by surface</p>
                    {Object.entries(surf).sort((a, b) => b[1] - a[1]).map(([s, u]) => (
                      <div key={s} className="flex items-center gap-3 py-1.5 text-sm">
                        <span className="w-32 shrink-0">{s}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(u / surfTotal) * 100}%` }} /></div>
                        <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground">{fmtPct0(u / surfTotal)}</span>
                      </div>
                    ))}
                    <p className="mt-2 text-xs text-muted-foreground"><strong>Extension &gt; Herond Browser</strong> — the wallet reaches more accounts as a standalone extension than through the Herond browser itself. (Lifetime distinct accounts, not monthly-active.)</p>
                  </div>
                </div>
              </Card>
            </Section>

            <Section title="Wallet — what to do next">
              <Actions cols={[
                { tone: "text-red-600", head: "🔴 Fix first", items: [`Activation: only ${fmtPct(txRate)} of wallets transact — drive created → first transaction`, `Recovery backup ${(lifeBackup * 100).toFixed(2)}% lifetime — push backup in onboarding`, `Creation leak ${leak.from} → ${leak.to} (−${fmtPct0(leak.drop)})`] },
                { tone: "text-amber-600", head: "🟡 Invest in", items: [`Swap reliability (${fmtPctRaw(swapNow)} → 80%+)`, `Multi-chain depth beyond ${topChain?.chain_name}`, "Convert browser users into wallet users (penetration low single-digit %)"] },
                { tone: "text-emerald-600", head: "🟢 Protect", items: [`Real swap volume (${fmtUsd(data.totals.swap_volume)} lifetime)`, "Keyless onboarding (lowest-friction path)", "Organic-only measurement (bots filtered)"] },
              ]} />
              <Card className="mt-4 border-dashed p-5">
                <h3 className="text-sm font-semibold">Not tracked yet — needed for a real wallet dashboard</h3>
                <p className="mt-2 text-sm text-muted-foreground">Funded-wallet rate &amp; balance/TVL · swap fee revenue &amp; take rate · scam/phishing blocks · dApp sessions · wallet-scoped platform split. Specs in <code>tickets/WALLET_METRICS_SPEC.md</code>. Until then, the wallet&rsquo;s money &amp; safety layers are blind spots.</p>
              </Card>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
