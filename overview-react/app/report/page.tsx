"use client";

import type { ReactNode } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, type ChartConfig } from "@/components/ui/chart";
import { SiAndroid, SiApple } from "@icons-pack/react-simple-icons";
import { cn } from "@/lib/utils";
import { pivotSeries } from "@/lib/data";
import { useOverview } from "@/lib/use-overview";
import { Delta, ErrorCard, Section, StatusPill, fmtCompact, fmtNum, fmtPct, fmtPct0, fmtPctRaw, monthLabel, weekRangeLabel } from "@/components/dash";
import { MetricCard, Spark } from "@/components/metric";

const OS_ALL = ["Windows", "macOS", "Android", "iOS"] as const;
type Os = (typeof OS_ALL)[number];
const OS_COLOR: Record<Os, string> = { Windows: "#3373f6", macOS: "#a855f7", Android: "#16c784", iOS: "#f59e0b" };
function MicrosoftIcon(props: React.SVGProps<SVGSVGElement>) {
  return (<svg viewBox="0 0 23 23" {...props}><path fill="#f25022" d="M1 1h10v10H1z" /><path fill="#7fba00" d="M12 1h10v10H12z" /><path fill="#00a4ef" d="M1 12h10v10H1z" /><path fill="#ffb900" d="M12 12h10v10H12z" /></svg>);
}
const OS_ICON: Record<Os, React.ComponentType<React.SVGProps<SVGSVGElement>>> = { Windows: MicrosoftIcon, macOS: SiApple, Android: SiAndroid, iOS: SiApple };
function OsIcon({ os, className }: { os: Os; className?: string }) { const I = OS_ICON[os]; return <I className={cn("size-4", className)} aria-hidden />; }
const TARGET = { crashFree: 0.995, d7: 0.1 };
const COMPETITORS: { name: string; d1: number; d7: number; d30: number; note?: string }[] = [
  { name: "Chrome", d1: 0.708875, d7: 0.677619, d30: 0.662972, note: "pre-installed default" },
  { name: "Brave", d1: 0.497262, d7: 0.385097, d30: 0.326653 },
  { name: "Cốc Cốc", d1: 0.456423, d7: 0.32385, d30: 0.241362 },
  { name: "Firefox", d1: 0.391823, d7: 0.277418, d30: 0.225197 },
  { name: "Edge", d1: 0.296411, d7: 0.186582, d30: 0.130704 },
];

// Rich explainer blocks (Vietnamese) under each mirrored section.
function Explain({ title, value, tone, children }: { title: string; value?: string; tone?: string; children: ReactNode }) {
  return (
    <Card className="mt-4 border-l-4 border-l-primary bg-primary/[0.03] p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        {value && <span className={cn("shrink-0 text-lg font-bold tabular-nums", tone)}>{value}</span>}
      </div>
      <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </Card>
  );
}
function Lead({ label, children }: { label: string; children?: ReactNode }) {
  return <p><strong className="text-foreground">{label}</strong> {children}</p>;
}
function Formula({ children }: { children: ReactNode }) {
  return <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border bg-muted/60 px-3 py-2 font-mono text-xs leading-relaxed text-foreground">{children}</pre>;
}
function Scale({ rows }: { rows: { k: string; v: ReactNode; here?: boolean }[] }) {
  return (
    <div className="overflow-hidden rounded-md border">
      <table className="w-full text-xs">
        <tbody>
          {rows.map((r) => (
            <tr key={r.k} className={cn("border-b last:border-0", r.here && "bg-primary/10")}>
              <td className="whitespace-nowrap px-3 py-1.5 font-semibold text-foreground">{r.k}</td>
              <td className="px-3 py-1.5 text-muted-foreground">{r.v}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
            <p className="mt-2 max-w-[62ch] text-muted-foreground">The same numbers &amp; charts as Browser Pulse (weekly, all platforms) — each section followed by what it means and the insight to take from it.</p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.pulse.data_as_of}</Badge>}
        </div>
      </header>

      {!data ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : (() => {
        // ---- replicate Browser Pulse computes, weekly · all platforms ----
        const os = [...OS_ALL];
        const cfg: ChartConfig = {}; for (const k of os) cfg[k] = { label: k, color: OS_COLOR[k] };
        const pv = pivotSeries(data.weekly);
        const complete = pv.data.filter((p) => os.every((k) => typeof p[k] === "number"));
        const last = complete.at(-1) ?? {}; const prev = complete.at(-2);
        const perOs = os.map((k) => {
          const value = Number((last as Record<string, number>)[k] ?? 0);
          const prevVal = Number((prev as Record<string, number> | undefined)?.[k] ?? 0);
          const series = pv.data.map((p) => ({ period: p.period as string, value: Number(p[k]) || 0 }));
          return { os: k, value, prevVal, wow: prevVal ? value / prevVal - 1 : 0, fill: `var(--color-${k})`, hex: OS_COLOR[k], series };
        });
        const total = perOs.reduce((s, d) => s + d.value, 0);
        const prevTotal = perOs.reduce((s, d) => s + d.prevVal, 0);
        const totalDelta = prevTotal ? total / prevTotal - 1 : 0;
        const trendData = pv.data.map((p) => { const o: Record<string, number | string> = { period: p.period as string }; for (const k of os) o[k] = (p[k] as number) ?? 0; return o; });
        const totalSeries = trendData.map((p) => ({ period: p.period as string, value: os.reduce((s, k) => s + (Number(p[k]) || 0), 0) }));
        const curP = (complete.at(-1)?.period as string) ?? ""; const prevP = (complete.at(-2)?.period as string) ?? "";

        const pick = (pts: { period: string }[], key: string) => {
          const s = pts.map((p) => ({ period: p.period, value: Number((p as unknown as Record<string, number>)[key]) || 0 }));
          return { s, value: s.at(-1)?.value ?? 0, delta: s.at(-2)?.value ? (s.at(-1)!.value / s.at(-2)!.value - 1) : 0 };
        };
        const eng = pick(data.engaged, "engaged_minutes");
        const mobileActive = Number((last as Record<string, number>)["Android"] ?? 0) + Number((last as Record<string, number>)["iOS"] ?? 0);
        const habit = pick(data.whuWeekly, "whu");

        const nuLast = data.newUsersOsWeekly.at(-1); const nuPrevRow = data.newUsersOsWeekly.at(-2);
        const nuVal = (row: typeof nuLast, o: Os) => Number((row as unknown as Record<string, number>)?.[o] ?? 0);
        const nuOs = os.map((o) => ({ os: o, value: nuVal(nuLast, o) })).sort((a, b) => b.value - a.value);
        const nuTotal = os.reduce((s, o) => s + nuVal(nuLast, o), 0);
        const nuDelta = os.reduce((s, o) => s + nuVal(nuPrevRow, o), 0) ? nuTotal / os.reduce((s, o) => s + nuVal(nuPrevRow, o), 0) - 1 : 0;
        const nuMax = Math.max(...nuOs.map((x) => x.value), 1);

        const fl = data.wauFlowWeekly.at(-1) ?? { period: "", retained: 0, churned: 0, resurrected: 0, new_active: 0 };
        const wauNow = fl.retained + fl.new_active + fl.resurrected;
        const net = wauNow - (fl.retained + fl.churned);

        const wkLast = pv.data.at(-1) ?? {};
        const stickOs = os.map((o) => { const wau = Number((wkLast as Record<string, number>)[o] ?? 0); const dau = Number((data.dauOs as unknown as Record<string, number>)[o] ?? 0); return { os: o, stick: wau ? dau / wau : 0 }; }).sort((a, b) => b.stick - a.stick);
        const stickDau = os.reduce((s, o) => s + Number((data.dauOs as unknown as Record<string, number>)[o] ?? 0), 0);
        const stickWau = os.reduce((s, o) => s + Number((wkLast as Record<string, number>)[o] ?? 0), 0);
        const stickOverall = stickWau ? stickDau / stickWau : 0;
        const stickMax = Math.max(...stickOs.map((x) => x.stick), 0.0001);

        const retMap = new Map(data.retOs.map((r) => [r.platform, r]));
        const retRows = os.map((o) => { const r = retMap.get(o); const cohort = r?.cohort ?? 0; return { os: o, has: !!r && cohort > 0, cohort, d1: cohort ? r!.d1r / cohort : 0, d7: cohort ? r!.d7r / cohort : 0, d30: cohort ? r!.d30r / cohort : 0 }; });
        const retSel = os.map((o) => retMap.get(o)).filter((r): r is NonNullable<typeof r> => !!r);
        const cohortSum = retSel.reduce((s, r) => s + r.cohort, 0);
        const totD1 = cohortSum ? retSel.reduce((s, r) => s + r.d1r, 0) / cohortSum : 0;
        const totD7 = cohortSum ? retSel.reduce((s, r) => s + r.d7r, 0) / cohortSum : 0;
        const totD30 = cohortSum ? retSel.reduce((s, r) => s + r.d30r, 0) / cohortSum : 0;

        const dlTot = (r?: { Android: number; iOS: number; Desktop: number }) => (r ? r.Android + r.iOS + r.Desktop : 0);
        const dlNow = data.downloads.at(-1); const dlPrevRow = data.downloads.at(-2);
        const dlMom = dlTot(dlPrevRow) ? dlTot(dlNow) / dlTot(dlPrevRow) - 1 : 0;
        const dlCard = (k: "Android" | "iOS" | "Desktop") => { const cur = Number(dlNow?.[k] ?? 0); const p = Number(dlPrevRow?.[k] ?? 0); return { cur, delta: p ? cur / p - 1 : 0, series: data.downloads.map((d) => ({ period: d.period, value: d[k] })) }; };
        const dlA = dlCard("Android"), dlI = dlCard("iOS"), dlD = dlCard("Desktop");
        const dlConfig: ChartConfig = { Android: { label: "Android", color: "#16c784" }, iOS: { label: "iOS", color: "#f59e0b" }, Desktop: { label: "Desktop", color: "#3373f6" } };

        const crashOs = (os.map((o) => o === "Android" ? { os: o, cf: data.crash.android_cf } : o === "iOS" ? { os: o, cf: data.crash.ios_cf } : null).filter(Boolean) as { os: Os; cf: number }[]).sort((a, b) => a.cf - b.cf);
        const worstCrashOs = crashOs[0]?.os;
        const versionsSorted = [...data.crashVersions].sort((a, b) => a.cf - b.cf);
        const worstVer = data.crashVersions.filter((v) => v.au >= 5000).sort((a, b) => a.cf - b.cf)[0];
        const iosWorst = data.crashVersions.find((v) => v.app_version === worstVer?.app_version && v.platform === "iOS");

        const mq = data.markets.map((m) => ({ country: m.country, value: m.wau, delta: m.wow as number | null }));
        const mqMax = mq[0]?.value ?? 1;

        const androidD7 = retRows.find((r) => r.os === "Android")?.d7 ?? 0;
        const androidShare = total ? (perOs.find((p) => p.os === "Android")?.value ?? 0) / total : 0;

        return (
          <>
            {/* North-star */}
            <Section title="North-star" aside={<span className="text-sm text-muted-foreground">the numbers the whole team moves</span>}>
              <div className="grid gap-4 lg:grid-cols-3">
                <MetricCard title="Weekly Engaged Attention" grain="week" value={`${fmtCompact(eng.value / 60)} h`} sub={mobileActive ? `≈ ${((eng.value / mobileActive) / 60).toFixed(1)} h / user` : undefined} delta={eng.delta} deltaLabel="WoW · mobile" ok={eng.delta >= 0} spark={eng.s} sparkFmt={(n) => `${fmtCompact(n / 60)} h`} />
                <MetricCard title="Total WAU" grain="week" value={fmtNum(total)} delta={totalDelta} deltaLabel="WoW" ok={totalDelta >= 0} spark={totalSeries} />
                <MetricCard title="Weekly Habitual Users (≥3 days)" grain="week" value={fmtNum(habit.value)} delta={habit.delta} deltaLabel="WoW" ok={habit.delta >= 0} spark={habit.s} />
              </div>
              <Explain title="Weekly Engaged Attention" value={`${fmtCompact(eng.value / 60)} h`}>
                <Lead label="Đây là gì:">tổng thời gian người dùng <em>thực sự tương tác</em> với trình duyệt trong tuần — không phải thời gian mở app, mà là thời gian chú ý chủ động. Đây là north-star vì &ldquo;sự chú ý&rdquo; chính là thứ sản phẩm tạo ra và (với quảng cáo) bán đi.</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`Engaged Attention = Σ engagement_time_msec ÷ 60000  (ra phút)
≈ ${((eng.value / mobileActive) / 60).toFixed(1)} h / user  =  tổng giờ ÷ số user mobile active`}</Formula>
                <Lead label="Cách đọc:">{fmtCompact(eng.value / 60)} giờ tổng tuần này; trung bình mỗi user mobile dành <strong>~{mobileActive ? ((eng.value / mobileActive) / 60).toFixed(1) : "—"} giờ/tuần</strong> (≈ {mobileActive ? (((eng.value / mobileActive) / 60) / 7 * 60).toFixed(0) : "—"} phút/ngày).</Lead>
                <Lead label="Với Herond cụ thể:">hiện <strong>chỉ tính mobile (Android + iOS)</strong>. Desktop bị loại tạm vì <code>engagement_time_msec</code> trên desktop là bộ đếm <em>tích lũy</em> (một event báo cả ngày/tuần), thổi phồng ~100× — đã ghi ticket <code>tickets/ENGAGEMENT_TIME_MSEC_FIX.md</code>. Nên con số này chưa gồm desktop; sửa xong sẽ bật lại.</Lead>
              </Explain>
              <Explain title="Total WAU & Habitual Users" value={fmtNum(total)}>
                <Lead label="Đây là gì:"><strong>WAU</strong> = số người dùng khác nhau (distinct) active trong tuần (tất cả nền tảng). <strong>Habitual</strong> = nhóm dùng ≥3 ngày/tuần — lõi trung thành.</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`WAU      = distinct users active trong 7 ngày (tuần ISO)
Habitual = distinct users có ≥ 3 ngày active trong tuần`}</Formula>
                <Lead label="Với Herond cụ thể:">WAU <strong>{fmtNum(total)}</strong>, gần như đi ngang WoW ({totalDelta >= 0 ? "+" : ""}{fmtPct(totalDelta)}) — base active không tăng theo tuần. Habitual <strong>{fmtNum(habit.value)}</strong> là phần cần bảo vệ trong khi sửa retention bên dưới.</Lead>
              </Explain>
            </Section>

            {/* Growth — WAU flow + trend + platform mix */}
            <Section title="Growth — what changed" aside={<span className="text-sm text-muted-foreground">WAU flow · all platforms · WoW</span>}>
              <Card className="p-5">
                <h3 className="text-sm font-semibold">Weekly Active Users (WAU)</h3>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-2xl font-bold tabular-nums">{fmtNum(wauNow)}</span>
                  <span className={cn("text-sm font-semibold tabular-nums", net >= 0 ? "text-emerald-600" : "text-red-600")}>{net >= 0 ? "▲" : "▼"} {fmtNum(Math.abs(net))} vs last week</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { l: "Retained", v: fl.retained, key: "retained", c: "text-foreground", s: "", spk: "#64748b" },
                    { l: "New", v: fl.new_active, key: "new_active", c: "text-emerald-600", s: "+", spk: "#16c784" },
                    { l: "Resurrected", v: fl.resurrected, key: "resurrected", c: "text-emerald-600", s: "+", spk: "#16c784" },
                    { l: "Churned", v: fl.churned, key: "churned", c: "text-red-600", s: "−", spk: "#ef4444" },
                  ].map((x) => (
                    <div key={x.l} className="rounded-lg border p-3">
                      <div className="text-xs text-muted-foreground">{x.l}</div>
                      <div className={cn("mt-0.5 text-lg font-bold tabular-nums", x.c)}>{x.s}{fmtNum(x.v)}</div>
                      <Spark data={data.wauFlowWeekly.map((p) => ({ period: p.period, value: (p as unknown as Record<string, number>)[x.key] }))} label={x.l} grain="week" color={x.spk} className="mt-1.5 h-8 w-full" />
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">WAU trend — by platform</h3>
                <ChartContainer config={cfg} className="h-[280px] w-full">
                  <AreaChart data={trendData} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => weekRangeLabel(String(p?.[0]?.payload?.period ?? ""))} />} />
                    {os.map((p) => <Area key={p} type="monotone" dataKey={p} stackId="1" stroke={`var(--color-${p})`} fill={`var(--color-${p})`} fillOpacity={0.25} strokeWidth={2} />)}
                  </AreaChart>
                </ChartContainer>
              </Card>

              <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <Card className="p-5">
                  <h3 className="text-sm font-semibold">Total &amp; mix</h3>
                  <ChartContainer config={cfg} className="mx-auto aspect-square max-h-[210px] w-full">
                    <PieChart>
                      <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="os" />} />
                      <Pie data={perOs} dataKey="value" nameKey="os" innerRadius={58} strokeWidth={3}>
                        {perOs.map((d) => <Cell key={d.os} fill={d.fill} />)}
                        <Label content={({ viewBox }) => viewBox && "cx" in viewBox ? (<text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle"><tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-2xl font-bold">{fmtNum(total)}</tspan><tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-xs">WAU</tspan></text>) : null} />
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                </Card>
                <div className="grid grid-cols-2 gap-4 lg:col-span-2">
                  {perOs.map((d) => (
                    <Card key={d.os} className="gap-0 p-5">
                      <div className="flex items-center gap-2">
                        <span className="grid size-6 place-items-center rounded-md" style={{ background: `${d.hex}1f`, color: d.hex }}><OsIcon os={d.os} /></span>
                        <span className="text-sm font-semibold">{d.os}</span>
                        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{((d.value / total) * 100).toFixed(1)}%</span>
                      </div>
                      <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{fmtNum(d.value)}</div>
                      <div className="mt-1"><Delta value={d.wow} label="WoW" /></div>
                      <Spark data={d.series} label={d.os} grain="week" color={d.hex} />
                    </Card>
                  ))}
                </div>
              </div>
              <Explain title="WAU flow — tăng/giảm từ đâu" value={`net ${net >= 0 ? "+" : "−"}${fmtNum(Math.abs(net))}`} tone={net >= 0 ? "text-emerald-600" : "text-red-600"}>
                <Lead label="Đây là gì:">phân rã WAU tuần này theo <em>nguồn gốc</em> mỗi người dùng, để một con số đi ngang vẫn lộ ra dòng chảy churn bên dưới.</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`WAU = Retained + New + Resurrected
Net so với tuần trước = (New + Resurrected) − Churned

Retained    = active cả tuần trước VÀ tuần này (lõi giữ lại)
New         = lần đầu xuất hiện (trong 10 tuần gần đây)
Resurrected = quay lại sau khi vắng ≥ 1 tuần (win-back)
Churned     = active tuần trước, KHÔNG active tuần này (rời đi)`}</Formula>
                <Lead label="Cách đọc:">{fmtNum(fl.retained)} ở lại + {fmtNum(fl.new_active)} mới + {fmtNum(fl.resurrected)} quay lại, trừ {fmtNum(fl.churned)} rời đi → WAU {fmtNum(wauNow)}. Donut + trend chia tổng đó theo nền tảng.</Lead>
                <Lead label="Với Herond cụ thể:"><strong>leaky bucket (xô rò)</strong>: acquisition (new + resurrected = {fmtNum(fl.new_active + fl.resurrected)}) khá lớn nhưng churn ({fmtNum(fl.churned)}) còn lớn hơn → net <strong className={net >= 0 ? "text-emerald-600" : "text-red-600"}>{net >= 0 ? "+" : "−"}{fmtNum(Math.abs(net))}</strong>. Sản phẩm <strong>~{fmtPct0(androidShare)} Android</strong>, desktop chỉ là phần nhỏ. <em>Đổ thêm install sẽ không làm WAU tăng cho tới khi cải thiện retention</em> (xem bên dưới).</Lead>
              </Explain>
            </Section>

            {/* Leading indicators */}
            <Section title="Leading indicators" aside={<span className="text-sm text-muted-foreground">predict future WAU</span>}>
              <div className="grid grid-cols-2 gap-4">
                <Card className="gap-0 p-5">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">New users / week</span>
                  <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtNum(nuTotal)}</div>
                  <div className="mt-1.5"><Delta value={nuDelta} label="WoW" /></div>
                  <div className="mt-4 space-y-2">
                    {nuOs.map((s) => (
                      <div key={s.os} className="flex items-center gap-2 text-sm">
                        <OsIcon os={s.os} className="size-3.5" /><span className="w-16 shrink-0 text-xs text-muted-foreground">{s.os}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(s.value / nuMax) * 100}%`, background: OS_COLOR[s.os] }} /></div>
                        <span className="w-14 shrink-0 text-right tabular-nums">{fmtNum(s.value)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card className="gap-0 p-5">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Stickiness (DAU/WAU)</span>
                  <div className="mt-1.5 flex items-baseline gap-2"><span className="text-3xl font-bold tracking-tight tabular-nums">{fmtPct(stickOverall)}</span><span className="text-xs font-medium text-muted-foreground">≈ {(stickOverall * 7).toFixed(1)} days / week</span></div>
                  <div className="mt-4 space-y-2">
                    {stickOs.map((s) => (
                      <div key={s.os} className="flex items-center gap-2 text-sm">
                        <OsIcon os={s.os} className="size-3.5" /><span className="w-16 shrink-0 text-xs text-muted-foreground">{s.os}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(s.stick / stickMax) * 100}%`, background: OS_COLOR[s.os] }} /></div>
                        <span className="w-12 shrink-0 text-right tabular-nums">{fmtPct(s.stick)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Retention by platform <span className="font-normal text-muted-foreground">· matured cohorts (30–60d) · D1 / D7 / D30</span></h3>
                <Table>
                  <TableHeader><TableRow><TableHead>Platform</TableHead><TableHead className="text-right">Cohort</TableHead><TableHead className="text-right">D1</TableHead><TableHead className="text-right">D7</TableHead><TableHead className="text-right">D30</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {retRows.map((r) => (
                      <TableRow key={r.os}>
                        <TableCell><span className="flex items-center gap-2"><OsIcon os={r.os} className="size-3.5" />{r.os}</span></TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{r.has ? fmtNum(r.cohort) : "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.has ? fmtPct(r.d1) : "—"}</TableCell>
                        <TableCell className={cn("text-right font-medium tabular-nums", r.has && (r.d7 >= TARGET.d7 ? "text-emerald-600" : "text-amber-600"))}>{r.has ? fmtPct(r.d7) : "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.has ? fmtPct(r.d30) : "—"}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="border-t-2 font-semibold hover:bg-transparent">
                      <TableCell>Total · 4/4</TableCell><TableCell className="text-right tabular-nums">{fmtNum(cohortSum)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(totD1)}</TableCell><TableCell className={cn("text-right tabular-nums", totD7 >= TARGET.d7 ? "text-emerald-600" : "text-amber-600")}>{fmtPct(totD7)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(totD30)}</TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Competitor browsers · Google Play · Android · Apr 2026</TableCell></TableRow>
                    {COMPETITORS.map((c) => (
                      <TableRow key={c.name} className="text-muted-foreground hover:bg-transparent">
                        <TableCell><span className="font-medium text-foreground/80">{c.name}</span>{c.note && <span className="ml-1.5 text-[10px]">({c.note})</span>}</TableCell>
                        <TableCell className="text-right">—</TableCell><TableCell className="text-right tabular-nums">{fmtPct(c.d1)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(c.d7)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(c.d30)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="text-muted-foreground hover:bg-transparent"><TableCell>Industry avg (mobile apps)</TableCell><TableCell className="text-right">—</TableCell><TableCell className="text-right tabular-nums">~25%</TableCell><TableCell className="text-right tabular-nums">~11%</TableCell><TableCell className="text-right tabular-nums">~6%</TableCell></TableRow>
                  </TableBody>
                </Table>
              </Card>
              <Explain title="New users / week" value={fmtNum(nuTotal)}>
                <Lead label="Đây là gì:">số người dùng <em>lần đầu</em> trong tuần (đỉnh phễu acquisition), xếp hạng theo nền tảng.</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`New users = Σ user mới theo ngày (từ daily metrics)
  desktop: cờ is_new_user   ·   mobile: event first_open`}</Formula>
                <Lead label="Với Herond cụ thể:">acquisition <strong>~{fmtPct0(nuOs[0] && nuTotal ? nuOs[0].value / nuTotal : 0)} {nuOs[0]?.os}</strong> — gần như toàn bộ người mới đến từ {nuOs[0]?.os}; desktop chỉ nhỏ giọt. Đây là nguồn cấp cho WAU, nhưng vô nghĩa nếu họ rụng ngay (xem Retention).</Lead>
              </Explain>

              <Explain title="Stickiness (DAU/WAU)" value={fmtPct(stickOverall)}>
                <Lead label="Đây là gì:">tỷ lệ độ &ldquo;dính&rdquo; — trong số người dùng trong tuần, trung bình mỗi ngày có bao nhiêu % quay lại dùng.</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`Stickiness = DAU / WAU = active trung bình 1 ngày / active trong tuần
Quy ra ngày dùng/tuần:  ${stickOverall.toFixed(3)} × 7 ≈ ${(stickOverall * 7).toFixed(1)} ngày/tuần`}</Formula>
                <Lead label="Cách đọc:"><strong>{fmtPct(stickOverall)}</strong> nghĩa là một ngày bất kỳ có ~{fmtPct0(stickOverall)} người-dùng-tuần đang active → một user điển hình mở Herond <strong>~{(stickOverall * 7).toFixed(1)} ngày/tuần</strong>, không phải mỗi ngày (đó là ý &ldquo;depth of weekly use&rdquo;).</Lead>
                <Lead label="Thang đánh giá (DAU/WAU):" />
                <Scale rows={[
                  { k: "< 25%", v: "Dùng thưa, chủ yếu ghé qua rồi đi", here: stickOverall < 0.25 },
                  { k: "35–50%", v: <>Khá tốt {stickOverall >= 0.35 && stickOverall <= 0.5 ? <strong className="text-foreground">— {fmtPct(stickOverall)} nằm ở đây</strong> : null}</>, here: stickOverall >= 0.35 && stickOverall <= 0.5 },
                  { k: "> 50%", v: "Rất dính, dùng gần như hàng ngày", here: stickOverall > 0.5 },
                ]} />
                <p>(Lưu ý: đây là DAU/<strong>WAU</strong>, khác DAU/<strong>MAU</strong> thường thấy — DAU/WAU luôn cao hơn vì mẫu số nhỏ hơn; đừng so với chuẩn &ldquo;20% là tốt&rdquo; của DAU/MAU.)</p>
                <Lead label="Vì sao nằm ở Leading indicators:">độ dính cao = thói quen đã hình thành = giữ chân tốt = WAU tương lai ổn định. Là tín hiệu <em>sớm</em>: stickiness tụt thì vài tuần sau WAU tụt theo, kể cả khi acquisition vẫn tốt.</Lead>
                <Lead label="Với Herond cụ thể:">mobile dính hơn desktop hẳn ({stickOs.map((s) => `${s.os} ${fmtPct0(s.stick)}`).join(" · ")}). {fmtPct(stickOverall)} là mức lành mạnh — nhưng phải nhìn cùng churn ở mục Growth: stickiness tốt nghĩa là <em>người ở lại</em> dùng đều; vấn đề là giữ cho họ đừng rời đi.</Lead>
                <p className="text-xs italic">Lưu ý dữ liệu: DAU lấy từ scorecards (desktop + mobile) — cần xác nhận là <em>trung bình 7 ngày</em> hay <em>ngày gần nhất</em>; hai cách cho con số hơi khác.</p>
              </Explain>

              <Explain title="Retention by platform (D1 / D7 / D30)" value={`D7 ≈ ${fmtPct(androidD7)}`} tone="text-red-600">
                <Lead label="Đây là gì:">theo dõi một <em>cohort</em> (nhóm người vào cùng kỳ) và đo bao nhiêu % còn quay lại sau 1 / 7 / 30 ngày. Đây là thước đo giữ-chân chuẩn nhất.</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`D7 = (số người của cohort còn active vào ngày 7) / (kích thước cohort)
Dùng cohort đã "trưởng thành" 30–60 ngày để đo được tới D30.`}</Formula>
                <Lead label="Thang đánh giá — D7 vs đối thủ:">(Google Play, Android, Apr 2026; Chrome* là mặc định cài sẵn nên cao bất thường)</Lead>
                <Scale rows={[
                  { k: "Chrome*", v: "67.8% — pre-installed default" },
                  { k: "Brave", v: "38.5%" },
                  { k: "Cốc Cốc", v: "32.4%" },
                  { k: "Firefox", v: "27.7%" },
                  { k: "Edge", v: "18.7%" },
                  { k: "Industry avg (apps)", v: "~11%" },
                  { k: "Herond (Android)", v: <strong className="text-red-600">{fmtPct(androidD7)}</strong>, here: true },
                ]} />
                <Lead label="Vì sao nằm ở Leading indicators:">retention của cohort hôm nay <em>dự báo</em> WAU vài tuần tới — giữ chân kém thì base sẽ co lại dù acquisition mạnh.</Lead>
                <Lead label="Với Herond cụ thể:">đây là <strong>vấn đề lớn nhất</strong>. D1 (~{fmtPct0(retRows.find((r) => r.os === "Android")?.d1 ?? 0)}) ngang đối thủ, nhưng D7 sụp còn <strong className="text-red-600">{fmtPct(androidD7)}</strong> — dưới cả mức trung bình app (~11%) và thua Brave ~5×. Tức ấn tượng đầu ổn, nhưng <strong>tuần đầu không biến người mới thành thói quen</strong>. (macOS cohort chỉ ~84 nên số dao động mạnh, đừng đọc kỹ.)</Lead>
              </Explain>
            </Section>

            {/* Downloads */}
            <Section title="Downloads &amp; acquisition" aside={<span className="flex items-center gap-2 text-sm text-muted-foreground"><Badge variant="secondary" className="font-semibold">Always monthly</Badge>installs · all platforms</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <MetricCard title="Downloads / month" value={fmtNum(dlTot(dlNow))} delta={dlMom} deltaLabel="MoM" ok={dlMom >= 0} spark={data.downloads.map((d) => ({ period: d.period, value: dlTot(d) }))} grain="month" />
                <MetricCard title="Android" value={fmtNum(dlA.cur)} delta={dlA.delta} deltaLabel="MoM" spark={dlA.series} grain="month" accent="#16c784" />
                <MetricCard title="iOS" value={fmtNum(dlI.cur)} delta={dlI.delta} deltaLabel="MoM" spark={dlI.series} grain="month" accent="#f59e0b" />
                <MetricCard title="Desktop" value={fmtNum(dlD.cur)} sub="Win + macOS" delta={dlD.delta} deltaLabel="MoM" spark={dlD.series} grain="month" accent="#3373f6" />
              </div>
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Monthly downloads by platform</h3>
                <ChartContainer config={dlConfig} className="h-[260px] w-full">
                  <BarChart data={data.downloads} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={20} tickFormatter={(v) => monthLabel(String(v))} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => monthLabel(String(p?.[0]?.payload?.period ?? ""))} />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="Android" stackId="d" fill="var(--color-Android)" /><Bar dataKey="iOS" stackId="d" fill="var(--color-iOS)" /><Bar dataKey="Desktop" stackId="d" fill="var(--color-Desktop)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </Card>
              <Explain title="Downloads / month" value={fmtNum(dlTot(dlNow))} tone={dlMom >= 0 ? "text-emerald-600" : "text-red-600"}>
                <Lead label="Đây là gì:">lượt cài đặt theo tháng, chia theo nền tảng. Luôn để theo <em>tháng</em> (acquisition báo cáo theo tháng; theo tuần thì desktop ~60/tuần quá nhiễu).</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`Downloads = first_open (mobile) + click_download (desktop) gộp theo tháng`}</Formula>
                <Lead label="Vì sao quan trọng:">là <em>nguồn cấp</em> cho &ldquo;new users&rdquo; ở trên — đỉnh trên cùng của phễu.</Lead>
                <Lead label="Với Herond cụ thể:"><strong>mobile-led, Android áp đảo</strong> và đang <strong>nguội</strong> ({dlMom >= 0 ? "+" : ""}{fmtPct(dlMom)} MoM, tụt từ đỉnh Feb ~83K về ~{fmtCompact(dlTot(dlNow))}/tháng). Phần giảm gần như toàn bộ là kênh Android; iOS &amp; desktop nhỏ nhưng đều. Acquisition nguội + retention yếu = rủi ro tăng trưởng cốt lõi.</Lead>
              </Explain>
            </Section>

            {/* Stability */}
            <Section title="Stability · crash-free &amp; crash rate" aside={<span className="text-sm text-muted-foreground">mobile · 30-day · from app_exception</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {os.map((o) => {
                  const m = o === "Android" ? { cf: data.crash.android_cf, cu: data.crash.android_crashed, ce: data.crash.android_events } : o === "iOS" ? { cf: data.crash.ios_cf, cu: data.crash.ios_crashed, ce: data.crash.ios_events } : null;
                  return (
                    <Card key={o} className="gap-0 p-5">
                      <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground"><OsIcon os={o} className="size-3.5" />{o}</span>{m && <StatusPill ok={m.cf >= TARGET.crashFree} />}</div>
                      {m ? (<><div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtPct(m.cf)}</div><div className={cn("mt-1.5 flex items-center gap-1.5 text-sm font-medium", m.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>crash rate {fmtPct(1 - m.cf)}{o === worstCrashOs && crashOs.length > 1 && <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">highest</span>}</div><div className="mt-1 text-xs text-muted-foreground tabular-nums">{fmtNum(m.cu)} users · {fmtNum(m.ce)} events</div></>) : (<><div className="mt-1.5 text-2xl font-semibold text-muted-foreground">—</div><div className="mt-1.5 text-sm text-muted-foreground">desktop crash not tracked yet</div></>)}
                    </Card>
                  );
                })}
              </div>
              {worstVer && (
                <div className="mt-4 rounded-lg border-l-[3px] border-l-amber-500 bg-amber-500/10 px-4 py-3"><p className="text-sm"><span className="font-bold">⚠ Watch this release.</span> v{worstVer.app_version} on <strong>{worstVer.platform}</strong> is only {fmtPct(worstVer.cf)} crash-free — {fmtNum(worstVer.cu)} of {fmtNum(worstVer.au)} users crashed ({fmtNum(worstVer.ce)} events), far below the ~99% of other builds.</p></div>
              )}
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">App versions <span className="font-normal text-muted-foreground">· mobile · 30-day · by crash rate</span></h3>
                <Table>
                  <TableHeader><TableRow><TableHead>Version</TableHead><TableHead>Platform</TableHead><TableHead className="text-right">Active users</TableHead><TableHead className="text-right">Crash-free</TableHead><TableHead className="text-right">Crash rate</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {versionsSorted.slice(0, 8).map((v, i) => (
                      <TableRow key={`${v.platform}-${v.app_version}`} className={cn(i === 0 && v.cf < TARGET.crashFree && "bg-amber-500/10")}>
                        <TableCell className="font-medium">v{v.app_version}{i === 0 && v.cf < TARGET.crashFree && <span className="ml-1.5 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">worst</span>}</TableCell>
                        <TableCell><span className="flex items-center gap-1.5 text-muted-foreground">{(v.platform === "Android" || v.platform === "iOS") && <OsIcon os={v.platform} className="size-3.5" />}{v.platform}</span></TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{fmtNum(v.au)}</TableCell>
                        <TableCell className={cn("text-right font-medium tabular-nums", v.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>{fmtPct(v.cf)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(1 - v.cf)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
              <Explain title="Crash-free rate" value={`${fmtPct(data.crash.android_cf)} / ${fmtPct(data.crash.ios_cf)}`}>
                <Lead label="Đây là gì:">tỷ lệ người dùng <em>không</em> gặp crash trong 30 ngày — tính theo <strong>người</strong> (một user crash nhiều lần vẫn đếm 1), chuẩn ngành.</Lead>
                <Lead label="Cách tính:" />
                <Formula>{`crash-free = 1 − (số user có ≥1 app_exception) / (số user active)
Mục tiêu ≥ 99.5%.  Mobile only — desktop chưa có event crash.`}</Formula>
                <Lead label="Cách đọc:">crash rate = 1 − crash-free. Bảng &ldquo;App versions&rdquo; xếp theo crash rate để lộ bản tệ nhất.</Lead>
                <Lead label="Với Herond cụ thể:"><strong>Android crash cao nhất</strong> ({fmtPct(1 - data.crash.android_cf)}) so với iOS ({fmtPct(1 - data.crash.ios_cf)}). Nguyên nhân dồn vào <strong>v{worstVer?.app_version} trên Android ({worstVer ? fmtPct(worstVer.cf) : "—"} crash-free)</strong>{iosWorst ? <> — cùng version đó trên iOS lại khỏe ({fmtPct(iosWorst.cf)})</> : ""} → <strong>lỗi riêng của Android</strong> ở bản đó, không phải toàn nền tảng. Cần rollback/hotfix đúng bản này. Windows/macOS chưa track crash (<code>tickets/DESKTOP_CRASH_TRACKING.md</code>).</Lead>
              </Explain>
            </Section>

            {/* Market quality */}
            <Section title="Market quality" aside={<span className="text-sm text-muted-foreground">top mobile markets · WAU · WoW</span>}>
              <Card className="p-5">
                <div className="flex flex-col">
                  {mq.map((m, i) => (
                    <div key={m.country} className={cn("flex items-center gap-3 py-2.5", i > 0 && "border-t")}>
                      <span className="w-28 shrink-0 text-sm font-medium">{m.country}</span>
                      <div className="flex-1"><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(m.value / mqMax) * 100}%` }} /></div></div>
                      <span className="w-16 shrink-0 text-right text-sm tabular-nums">{fmtCompact(m.value)}</span>
                      {m.delta !== null ? <span className={cn("w-16 shrink-0 text-right text-sm font-semibold tabular-nums", m.delta >= 0 ? "text-emerald-600" : "text-red-600")}>{m.delta >= 0 ? "▲" : "▼"}{fmtPct(Math.abs(m.delta))}</span> : <span className="w-16 shrink-0" />}
                    </div>
                  ))}
                </div>
              </Card>
              <Explain title="Market quality" value={mq[0]?.country ?? "—"}>
                <Lead label="Đây là gì:">top thị trường mobile theo WAU, kèm thay đổi WoW — cho biết tăng trưởng đến/đi từ đâu.</Lead>
                <Lead label="Với Herond cụ thể:">reach <strong>tập trung</strong> — {mq.slice(0, 2).map((m) => m.country).join(" + ")} ≈ 40% — và mọi thị trường lớn đều <strong>đi ngang hoặc co lại WoW</strong>. Tín hiệu này nghiêng về <strong>reactivation</strong> (kích hoạt lại người cũ) ở các thị trường lõi, hơn là chỉ chạy đi tìm vùng địa lý mới.</Lead>
              </Explain>
            </Section>

            {/* Bottom line */}
            <Section title="Kết luận">
              <Card className="border-l-4 border-l-primary p-5">
                <p className="text-sm leading-relaxed">Herond Browser <strong>kéo được người dùng về nhưng không giữ được</strong>: WAU {fmtNum(total)} đi ngang, churn vượt acquisition (net {net >= 0 ? "+" : "−"}{fmtNum(Math.abs(net))}/tuần), và D7 retention (~{fmtPct0(androidD7)}) thua mọi đối thủ. Acquisition đang nguội và chỉ dựa vào Android. Hai việc cần ưu tiên: <strong>kích hoạt tuần đầu</strong> (chỗ rò retention) và <strong>hotfix v{worstVer?.app_version} trên Android</strong> (regression crash) — đồng thời bảo vệ &ldquo;cỗ máy hồi sinh&rdquo; (~{fmtCompact(fl.resurrected)}/tuần) và chất lượng iOS. Hai tín hiệu còn chưa đáng tin và đã ghi ticket: engaged-time desktop và crash desktop.</p>
              </Card>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
