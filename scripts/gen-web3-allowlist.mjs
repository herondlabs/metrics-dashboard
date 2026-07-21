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
