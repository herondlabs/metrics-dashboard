"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bug } from "lucide-react";
import { useOverview } from "@/lib/use-overview";
import { pivotSeries } from "@/lib/data";
import { ErrorCard, Section, fmtCompact, fmtNum, fmtPct, fmtPct0, fmtPctRaw, fmtUsd, monthLabel } from "@/components/dash";
import { InfoTip, MetricCard, type SparkPoint } from "@/components/metric";

const APRIL = "2026-04"; // bot/airdrop spike month — kept by default, dropped by the Clean bot spike toggle

type MonthlyRow = { period: string };

export default function WalletPage() {
  const { data, error } = useOverview();
  const [cleanBotSpike, setCleanBotSpike] = useState(false);
  if (error) return <ErrorCard error={error} />;

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      <header className="border-b py-8">
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-5 rounded bg-primary" /> Herond Analytics · Internal
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Wallet</h1>
            <p className="mt-2 max-w-[58ch] text-muted-foreground">
              The in-browser Web3 wallet, measured as a feature of the browser — adoption, creation funnel, swaps and backup discipline.
            </p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.pulse.data_as_of}</Badge>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Badge variant="secondary" className="font-semibold">Always monthly</Badge>
          <Toggle pressed={cleanBotSpike} onPressedChange={setCleanBotSpike} variant="outline" size="sm" className="gap-1.5 px-3 data-[state=on]:border-amber-500 data-[state=on]:bg-amber-500/15 data-[state=on]:text-amber-700">
            <Bug className="size-3.5" /> Clean bot spike
          </Toggle>
        </div>
        <p className="mt-2 max-w-[88ch] text-xs text-muted-foreground">
          Wallet telemetry is monthly only. {cleanBotSpike
            ? "April-2026 (bot/airdrop spike) is removed, so MoM compares the last two clean months."
            : "April-2026 is included by default; toggle Clean bot spike to drop that anomaly month from MoM and the trends."}
        </p>
      </header>

      {!data ? (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : (() => {
        const clean = <T extends MonthlyRow>(rows: T[]) => (cleanBotSpike ? rows.filter((p) => p.period !== APRIL) : rows);
        const mkSeries = (rows: MonthlyRow[], key: string): SparkPoint[] =>
          clean(rows).map((p) => ({ period: p.period, value: Number((p as unknown as Record<string, number>)[key]) || 0 }));
        const mom = (s: SparkPoint[]) => {
          const cur = s.at(-1)?.value ?? 0;
          const prev = s.at(-2)?.value ?? 0;
          return { cur, delta: prev ? cur / prev - 1 : 0, curP: s.at(-1)?.period ?? "", prevP: s.at(-2)?.period ?? "", s };
        };
        const win = (curP: string, prevP: string) => `Window: ${monthLabel(curP)} vs ${monthLabel(prevP)}${cleanBotSpike ? " (April excluded)" : ""}.`;

        const mau = mom(mkSeries(data.walletMauMonthly, "mau"));
        const nw = mom(mkSeries(data.walletNew, "new_wallets"));
        const swap = mom(mkSeries(data.walletSwap, "success_rate"));
        const backup = mom(mkSeries(data.walletBackup, "backup_pct"));

        // Penetration trend = wallet MAU ÷ browser MAU per month.
        const pv = pivotSeries(data.monthly);
        const brByPeriod = new Map<string, number>();
        for (const row of pv.data) brByPeriod.set(row.period as string, pv.platforms.reduce((s, k) => s + (Number(row[k]) || 0), 0));
        const penSeries: SparkPoint[] = clean(data.walletMauMonthly)
          .map((w) => { const br = brByPeriod.get(w.period) ?? 0; return { period: w.period, value: br ? w.mau / br : 0 }; })
          .filter((p) => p.value > 0);
        const pen = mom(penSeries);

        // Creation funnel conversion + biggest leak.
        const steps = data.funnel;
        const fTop = steps[0]?.unique_users || 1;
        const overallConv = (steps.at(-1)?.unique_users ?? 0) / fTop;
        let leak = { from: "", to: "", drop: 0 };
        for (let i = 1; i < steps.length; i++) {
          const d = steps[i - 1].unique_users ? 1 - steps[i].unique_users / steps[i - 1].unique_users : 0;
          if (d > leak.drop) leak = { from: steps[i - 1].step_label, to: steps[i].step_label, drop: d };
        }
        const funnelData = steps.map((s) => ({ ...s, conv: s.unique_users / fTop }));

        // Chain concentration.
        const chainTotal = data.chain.reduce((s, c) => s + c.volume_usd, 0) || 1;
        const topChain = data.chain[0];
        const topChainPct = topChain ? topChain.volume_usd / chainTotal : 0;

        // Transacting depth + meaningful retention (newly surfaced).
        const mtu = mom(mkSeries(data.walletMtu, "active_wallets"));
        const signing = mom(mkSeries(data.walletSigning, "signing_monthly"));
        const signingCumul = data.walletSigning.at(-1)?.signing_cumul ?? 0;
        const ret = mom(clean(data.walletRetention7d).filter((r) => r.creators > 0).map((r) => ({ period: r.period, value: r.retention_pct })));

        const newClean = clean(data.walletNew);

        return (
          <>
            {/* Adoption */}
            <Section title="Adoption" aside={<span className="text-sm text-muted-foreground">a feature of the browser, not a separate product</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <MetricCard
                  title="Wallet MAU" grain="month" value={fmtNum(mau.cur)} delta={mau.delta} deltaLabel="MoM" spark={mau.s} accent="var(--chart-2)"
                  info={<><p><strong>What.</strong> Distinct wallets active in the month (opened the wallet).</p><p>{win(mau.curP, mau.prevP)}</p></>}
                />
                <MetricCard
                  title="Transacting wallets / mo" grain="month" value={fmtNum(mtu.cur)} delta={mtu.delta} deltaLabel="MoM" spark={mtu.s} accent="var(--primary)"
                  info={<><p><strong>What.</strong> Wallets that signed ≥1 action (swap / send / approve) — the closest thing to a transacting-users north star (MTU). A funded, transacting wallet is the real unit of value, vs just &ldquo;opened&rdquo;.</p><p>{win(mtu.curP, mtu.prevP)}</p></>}
                />
                <MetricCard
                  title="Penetration" grain="month" value={fmtPct(pen.cur)} delta={pen.delta} deltaLabel="MoM" spark={pen.s} sparkFmt={fmtPct} accent="var(--chart-3)"
                  info={<><p><strong>What.</strong> Share of browser users who use the wallet.</p><p><strong>How.</strong> Wallet MAU ÷ browser MAU (all platforms), per month. Rough — denominators span platform-bucket noise.</p><p>{win(pen.curP, pen.prevP)}</p></>}
                />
                <MetricCard
                  title="New wallets / mo" grain="month" value={fmtNum(nw.cur)} delta={nw.delta} deltaLabel="MoM" spark={nw.s} accent="var(--chart-2)"
                  info={<><p><strong>What.</strong> First-time wallet creations (organic).</p><p>{cleanBotSpike ? "April-2026 (205K) bot/airdrop spike is excluded." : "Includes the April-2026 (205K) bot/airdrop spike — toggle Clean bot spike to drop it."}</p><p>{win(nw.curP, nw.prevP)}</p></>}
                />
                <MetricCard
                  title="Swap success rate" grain="month" value={fmtPctRaw(swap.cur)} delta={swap.delta} deltaLabel="MoM" ok={swap.cur >= 80}
                  spark={swap.s} sparkFmt={(n) => `${n.toFixed(0)}%`} accent="var(--primary)"
                  info={<><p><strong>What.</strong> Share of initiated swaps that complete.</p><p>Target ≥ 80%. {win(swap.curP, swap.prevP)}</p></>}
                />
                <MetricCard
                  title="Backup adoption" grain="month" value={fmtPctRaw(backup.cur)} delta={backup.delta} deltaLabel="MoM" ok={backup.cur >= 25}
                  spark={backup.s} sparkFmt={(n) => `${n.toFixed(0)}%`} accent="var(--chart-2)"
                  info={<><p><strong>What.</strong> Share of new wallets that back up their seed phrase — a safety/retention signal.</p><p>Target ≥ 25%. {win(backup.curP, backup.prevP)}</p></>}
                />
                <MetricCard
                  title="Cumulative swap volume" grain="month" value={fmtUsd(data.totals.swap_volume)} hint={`${topChain?.chain_name ?? ""} ≈ ${fmtPct0(topChainPct)}`}
                  info={<><p><strong>What.</strong> Lifetime USD swapped through the wallet.</p><p>Concentrated on {topChain?.chain_name} ({fmtPct0(topChainPct)} of volume). Jan–Apr had a tracking gap (zeros), recovered from May.</p></>}
                />
              </div>
            </Section>

            {/* Creation funnel & chain mix */}
            <Section title="Creation funnel & chain mix">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-5">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                    Wallet creation funnel
                    <span className="font-normal text-muted-foreground">· {fmtPct0(overallConv)} complete</span>
                    <InfoTip><><p><strong>What.</strong> Unique users reaching each step of wallet creation.</p><p>Conversion = step ÷ first step. {fmtPct0(overallConv)} of starters finish; biggest single drop is {leak.from} → {leak.to} (−{fmtPct0(leak.drop)}).</p></></InfoTip>
                  </h3>
                  <ChartContainer config={{ unique_users: { label: "Users", color: "var(--chart-3)" } }} className="h-[280px] w-full">
                    <BarChart data={funnelData} layout="vertical" margin={{ left: 8, right: 56 }}>
                      <CartesianGrid horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => fmtCompact(v as number)} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="step_label" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="unique_users" fill="var(--color-unique_users)" radius={4}>
                        <LabelList dataKey="conv" position="right" formatter={(v) => (v == null ? "" : fmtPct0(Number(v)))} className="fill-muted-foreground" fontSize={11} />
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                  <p className="mt-2 text-xs text-muted-foreground">Biggest leak: <strong className="text-foreground">{leak.from} → {leak.to}</strong> drops {fmtPct0(leak.drop)}. Labels show % of users who started.</p>
                </Card>
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-semibold">Swap volume by chain <span className="font-normal text-muted-foreground">· {topChain?.chain_name} ≈ {fmtPct0(topChainPct)}</span></h3>
                  <ChartContainer config={{ volume_usd: { label: "Volume", color: "var(--chart-4)" } }} className="h-[280px] w-full">
                    <BarChart data={data.chain} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <CartesianGrid horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => fmtUsd(v as number)} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="chain_name" width={80} tickLine={false} axisLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="volume_usd" fill="var(--color-volume_usd)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                  <p className="mt-2 text-xs text-muted-foreground">{fmtPct0(topChainPct)} of volume sits on {topChain?.chain_name} — single-chain concentration risk; multi-chain depth is thin.</p>
                </Card>
              </div>
            </Section>

            {/* Activity & retention — transacting behaviour, newly surfaced */}
            <Section title="Activity & retention" aside={<span className="text-sm text-muted-foreground">do they transact — and come back?</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <MetricCard
                  title="7-day swap retention" grain="month" value={fmtPctRaw(ret.cur)} delta={ret.delta} deltaLabel="MoM" ok={ret.cur >= 10}
                  spark={ret.s} sparkFmt={(n) => `${n.toFixed(0)}%`} accent="var(--chart-2)"
                  info={<><p><strong>What.</strong> Of wallets created in a cohort month, the share that completed a swap within 7 days — the meaningful &ldquo;did they actually use it&rdquo; retention (not app-open).</p><p>{win(ret.curP, ret.prevP)}</p></>}
                />
                <MetricCard
                  title="Transacting rate" grain="month" value={fmtPct(mau.cur ? mtu.cur / mau.cur : 0)} ok={mau.cur ? mtu.cur / mau.cur >= 0.1 : false}
                  hint={`${fmtNum(mtu.cur)} of ${fmtNum(mau.cur)} active wallets`}
                  info={<><p><strong>What.</strong> Transacting wallets ÷ active wallets — the activation gap. Under ~1% means almost everyone who opens the wallet never transacts.</p></>}
                />
                <MetricCard
                  title="Signing events / mo" grain="month" value={fmtNum(signing.cur)} delta={signing.delta} deltaLabel="MoM" spark={signing.s} accent="var(--primary)"
                  info={<><p><strong>What.</strong> Swap / send / approve confirmation <em>events</em> per month (not users, and not identity-filtered — so far above the transacting-wallet count). {fmtNum(signingCumul)} lifetime.</p><p>{win(signing.curP, signing.prevP)}</p></>}
                />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Only ~{fmtPct(mau.cur ? mtu.cur / mau.cur : 0)} of monthly-active wallets transact — a large activation gap. Wallet adoption by platform/surface isn&rsquo;t shown: the available source counts all browser users, not wallet users (see tickets/WALLET_METRICS_SPEC.md).</p>
            </Section>

            {/* Trends */}
            <Section title="Trends" aside={<span className="text-sm text-muted-foreground">monthly · {cleanBotSpike ? "April excluded" : "April included"}</span>}>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-semibold">New wallets / month <span className="font-normal text-muted-foreground">· organic</span></h3>
                  <ChartContainer config={{ new_wallets: { label: "New wallets", color: "var(--chart-2)" } }} className="h-[260px] w-full">
                    <BarChart data={newClean} margin={{ left: 4, right: 8, top: 8 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v) => monthLabel(String(v))} />
                      <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v) => fmtCompact(v as number)} />
                      <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => monthLabel(String(p?.[0]?.payload?.period ?? ""))} />} />
                      <Bar dataKey="new_wallets" fill="var(--color-new_wallets)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                  <p className="mt-2 text-xs text-muted-foreground">{cleanBotSpike ? "April 2026 (205K) excluded — a bot/airdrop spike, not organic signups." : "The April-2026 spike (205K) is a bot/airdrop event, not organic — toggle Clean bot spike to exclude it."}</p>
                </Card>
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-semibold">Swap success rate / month <span className={swap.cur >= 80 ? "font-normal text-muted-foreground" : "font-normal text-amber-600"}>· ~{swap.cur.toFixed(0)}%</span></h3>
                  <ChartContainer config={{ success_rate: { label: "Success", color: "var(--primary)" } }} className="h-[260px] w-full">
                    <LineChart data={data.walletSwap} margin={{ left: 4, right: 12, top: 8 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tickFormatter={(v) => monthLabel(String(v))} />
                      <YAxis domain={[50, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} width={40} />
                      <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => monthLabel(String(p?.[0]?.payload?.period ?? ""))} />} />
                      <Line type="monotone" dataKey="success_rate" stroke="var(--color-success_rate)" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ChartContainer>
                </Card>
              </div>
            </Section>

            {/* What to do next */}
            <Section title="What to do next">
              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  { tone: "text-red-600", head: "🔴 Fix first", items: [`Creation leak: ${leak.from} → ${leak.to} drops ${fmtPct0(leak.drop)}`, `Swap success ${fmtPctRaw(swap.cur)} — ${swap.cur >= 80 ? "hold above" : "below"} the 80% target`, `${topChain?.chain_name} concentration ${fmtPct0(topChainPct)} — single-chain risk`] },
                  { tone: "text-amber-600", head: "🟡 Invest in", items: [`Penetration ${fmtPct(pen.cur)} of browser MAU — convert active browser users`, `Only ${fmtPctRaw(ret.cur)} swap within 7 days — drive created → first transaction`, `Multi-chain depth beyond ${topChain?.chain_name}`] },
                  { tone: "text-emerald-600", head: "🟢 Protect", items: [`Backup adoption ${fmtPctRaw(backup.cur)} (safety + retention)`, `Real swap volume (${fmtUsd(data.totals.swap_volume)} lifetime)`, "Organic-only measurement (April bot spike filtered)"] },
                ].map((col) => (
                  <Card key={col.head} className="p-5">
                    <h3 className={`mb-3 text-sm font-semibold ${col.tone}`}>{col.head}</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">{col.items.map((it) => <li key={it} className="border-b pb-2 last:border-0 last:pb-0">{it}</li>)}</ul>
                  </Card>
                ))}
              </div>
            </Section>

            {/* Methodology */}
            <Section title="Methodology & data quality">
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Cadence</strong> — wallet telemetry is monthly only (no weekly). MoM compares the last complete month vs the prior month; April-2026 is included by default and dropped by the <strong>Clean bot spike</strong> toggle.</li>
                <li><strong className="text-foreground">Penetration</strong> — wallet MAU ÷ browser MAU (all platforms); rough (denominators span platform-bucket noise) but directionally low single-digit %.</li>
                <li><strong className="text-foreground">April 2026</strong> — the 205K new-wallet spike is a bot/airdrop event; shown by default and removed by the Clean bot spike toggle, always kept in lifetime totals.</li>
                <li><strong className="text-foreground">Jan–Apr volume gap</strong> — a known tracking-pipeline gap (zeros), recovered from May; lifetime volume is understated for that window.</li>
                <li><strong className="text-foreground">Organic only</strong> — excludes <code>script</code>-tagged bot traffic; queried client-side from parquet via DuckDB-WASM.</li>
              </ul>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
