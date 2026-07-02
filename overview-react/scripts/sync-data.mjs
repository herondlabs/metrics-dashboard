// Sync Evidence's materialized parquet into the React app's /public/data.
//
// The Evidence pipeline (root: `npm run sources`) queries BigQuery and writes
// parquet to `.evidence/template/static/data/<schema>/<name>/<name>.parquet`.
// The React app reads the identical layout from `public/data`. So refreshing the
// dashboard's data is just: run sources (root) -> run this -> build/dev.
//
// Wired as predev + prebuild, so the app always renders the latest synced parquet.
import { cpSync, existsSync, rmSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../../.evidence/template/static/data", import.meta.url));
const DST = fileURLToPath(new URL("../public/data", import.meta.url));

function countParquet(dir) {
  let n = 0;
  if (!existsSync(dir)) return 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) n += countParquet(p);
    else if (e.name.endsWith(".parquet")) n += 1;
  }
  return n;
}

if (!existsSync(SRC) || countParquet(SRC) === 0) {
  // No freshly-materialized Evidence parquet (e.g. a CI build with committed data,
  // or before `npm run sources` has run). Keep whatever is already in public/data
  // and skip — do NOT fail the build.
  console.warn(
    "[sync-data] No Evidence parquet at " + SRC + " — keeping committed public/data, skipping sync.\n" +
    "  (Run `npm run sources` at the repo root to refresh from BigQuery.)"
  );
  process.exit(0);
}

const before = countParquet(DST);
// Clean mirror: drop stale tables, then copy only data artifacts.
if (existsSync(DST)) rmSync(DST, { recursive: true, force: true });
cpSync(SRC, DST, {
  recursive: true,
  force: true,
  filter: (s) => statSync(s).isDirectory() || s.endsWith(".parquet") || s.endsWith(".schema.json"),
});
const after = countParquet(DST);
console.log(`[sync-data] Evidence -> public/data : ${after} parquet synced (was ${before}).`);
