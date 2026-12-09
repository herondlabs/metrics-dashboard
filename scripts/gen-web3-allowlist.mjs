// Splice the tier-1 domain allowlist (from reports/web3-audience/web3_domain_whitelist.csv)
// into every SQL file that carries WEB3_TIER1_START/END markers. Single source of truth:
// the CSV. Run after any CSV change: `node scripts/gen-web3-allowlist.mjs`.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const CSV = `${root}reports/web3-audience/web3_domain_whitelist.csv`;
const TARGETS = [
  `${root}sources/herond_us/web3_ns_headline.sql`,
  `${root}sources/herond_us/web3_ns_weekly.sql`,
  `${root}sources/herond_us/web3_ns_funnel.sql`,
  `${root}sources/herond_us/web3_ns_flow.sql`,
  `${root}sources/herond_us/web3_ns_top_domains.sql`,
  `${root}sources/herond_us/web3_ns_platform.sql`,
  `${root}sources/herond_us/web3_ns_category.sql`,
];
const START = "-- WEB3_TIER1_START";
const END = "-- WEB3_TIER1_END";

const rows = readFileSync(CSV, "utf8").trim().split("\n").slice(1);
const domains = rows
  .map((r) => r.split(","))
  .filter((c) => c[1] === "1")
  .map((c) => c[0].toLowerCase())
  .filter((d, i, a) => d && a.indexOf(d) === i)
  .sort();
if (domains.length < 100) throw new Error(`suspiciously few tier-1 domains: ${domains.length}`);

// SQL literal list, wrapped ~8 domains per line for readable diffs.
const lines = [];
for (let i = 0; i < domains.length; i += 8) {
  lines.push(domains.slice(i, i + 8).map((d) => `'${d.replace(/'/g, "")}'`).join(",") + (i + 8 < domains.length ? "," : ""));
}
const block = `${START}\n${lines.join("\n")}\n${END}`;

for (const file of TARGETS) {
  let src;
  try { src = readFileSync(file, "utf8"); } catch { continue; } // later tasks create the rest
  const re = new RegExp(`${START}[\\s\\S]*?${END}`);
  if (!re.test(src)) throw new Error(`no marker block in ${file}`);
  writeFileSync(file, src.replace(re, block));
  console.warn(`[gen-web3-allowlist] ${file.split("/").pop()}: ${domains.length} tier-1 domains`);
}

// ---- TS constants in the dashboard lib, regenerated from the same CSVs so the UI can
// never drift from the data files (audit 2026-07-22: they were hand-copied snapshots). ----
const TS = `${root}overview-react/lib/web3northstar.ts`;
const today = new Date().toISOString().slice(0, 10);
const curated = rows.map((r) => r.split(",")).filter((c) => c[1] === "1" && c[2] === "curated").length;
const wlBlock = `// WEB3_GEN_WHITELIST_START
export const WHITELIST = { total: ${domains.length}, curated: ${curated}, keyword: ${domains.length - curated}, asOf: "${today}" };
// WEB3_GEN_WHITELIST_END`;

const t2rows = readFileSync(`${root}reports/web3-audience/tier2_covisit.csv`, "utf8")
  .trim().split("\n").slice(1).map((r) => r.split(","));
const baseline = t2rows.find((c) => c[0] === "__BASELINE_ALL_USERS__");
const herond = t2rows.find((c) => c[0] === "herond.org");
if (!baseline || !herond) throw new Error("tier2_covisit.csv is missing the baseline or herond.org row");
const t2 = t2rows
  .filter((c) => c[0] !== "__BASELINE_ALL_USERS__" && c[0] !== "herond.org")
  .map((c) => ({ domain: c[0], users: Number(c[1]), pct: parseFloat(c[3]) }))
  .sort((a, b) => b.pct - a.pct);
const t2Block = `// WEB3_GEN_TIER2_START
export const TIER2_BASELINE_PCT = ${parseFloat(baseline[3])};

// Herond-owned surfaces are counted 100% into Potential (explicit domain list in
// web3_ns_headline.sql). Their measured co-visit rate — the share of herond.org
// visitors who also browse other crypto sites — from tier2_covisit.csv (herond.org row).
export const HEROND_SURFACE = { covisitPct: ${parseFloat(herond[3])}, asOf: "${today}" };
export const TIER2_COVISIT: { domain: string; users: number; pct: number }[] = [
${t2.map((t) => `  { domain: "${t.domain}", users: ${t.users}, pct: ${t.pct} },`).join("\n")}
];
// WEB3_GEN_TIER2_END`;

let ts = readFileSync(TS, "utf8");
for (const [marker, blk] of [["WHITELIST", wlBlock], ["TIER2", t2Block]]) {
  const re = new RegExp(`// WEB3_GEN_${marker}_START[\\s\\S]*?// WEB3_GEN_${marker}_END`);
  if (!re.test(ts)) throw new Error(`no WEB3_GEN_${marker} marker block in web3northstar.ts`);
  ts = ts.replace(re, blk);
}
writeFileSync(TS, ts);
console.warn(`[gen-web3-allowlist] web3northstar.ts: WHITELIST(${domains.length}) + TIER2_COVISIT(${t2.length}) regenerated`);
