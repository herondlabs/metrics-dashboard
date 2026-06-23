// Build the event-tracking catalog DATA from the live BigQuery event catalog.
//
//   npm run build:event-catalog     (runs this, then scripts/event-tracking/to-xlsx.py)
//
// Reads the same service-account creds Evidence uses (.env: EVIDENCE_SOURCE__*), queries both
// datasets, derives Category/Behavior/Trigger/Success-Fail from event names, and writes a
// structured JSON (scripts/event-tracking/catalog.json) consumed by to-xlsx.py to produce
// event-tracking.xlsx. Phase / Prio / Design are left blank for the team. Cost is controlled
// with a per-query maximumBytesBilled cap.
//
// Datasets:
//   analytics_511186310  = Firebase GA4 (mobile-only auto events)
//   analytics            = Herond Browser custom telemetry, ALL platforms. The `platform`
//                          field is the build id: `-bc` = browser client (winx64-bc/osxarm64-bc
//                          = desktop, android-bc/ios = mobile). Most product events fire on both.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BigQuery } from '@google-cloud/bigquery';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(projectRoot, 'scripts/event-tracking/catalog.json');
const CAP = String(25 * 1024 ** 3);

// ---- creds from .env (line-based; private_key is one line with literal \n) ----
const env = {};
for (const line of fs.readFileSync(path.join(projectRoot, '.env'), 'utf8').split('\n')) {
  const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
  if (!m) continue;
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  env[m[1]] = v;
}
const client = (p) => new BigQuery({
  projectId: env[`EVIDENCE_SOURCE__${p}__project_id`],
  credentials: { client_email: env[`EVIDENCE_SOURCE__${p}__client_email`], private_key: (env[`EVIDENCE_SOURCE__${p}__private_key`] || '').replace(/\\n/g, '\n') },
  location: env[`EVIDENCE_SOURCE__${p}__location`],
});
const us = client('herond_us'), apac = client('herond_apac');
const P = env['EVIDENCE_SOURCE__herond_us__project_id'];
const unwrap = (r) => JSON.parse(JSON.stringify(r, (k, v) => (v && v.value !== undefined && Object.keys(v).length === 1 ? v.value : v)));
async function q(c, sql, label) {
  const [rows] = await c.query({ query: sql, maximumBytesBilled: CAP });
  console.log(`  [${label}] ${rows.length} rows`);
  return unwrap(rows);
}

// ---------- extract ----------
console.log('Querying BigQuery...');
const dCounts = await q(us, `
  SELECT event_name, COUNT(*) AS vol, COUNT(DISTINCT user_id) AS users,
    CAST(MAX(DATE(event_timestamp)) AS STRING) AS last_seen
  FROM \`${P}.analytics.events\` WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 90 DAY)
  GROUP BY event_name ORDER BY vol DESC`, 'desktop counts');
const dParams = await q(us, `
  SELECT event_name, p.key AS param_key, COUNT(*) AS n
  FROM \`${P}.analytics.events\`, UNNEST(parameters) p WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
  GROUP BY event_name, param_key`, 'desktop params');
const dEvPlat = await q(us, `
  SELECT event_name,
    CASE WHEN LOWER(platform) LIKE '%android%' OR LOWER(platform) LIKE '%ios%' THEN 'mobile'
         WHEN LOWER(platform) LIKE '%win%' OR LOWER(platform) LIKE '%osx%' OR LOWER(platform) LIKE '%mac%' OR LOWER(platform) LIKE '%linux%' THEN 'desktop'
         ELSE 'other' END AS plat_class, COUNT(*) AS n
  FROM \`${P}.analytics.events\` WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
  GROUP BY event_name, plat_class`, 'desktop platform split');
const mCounts = await q(apac, `
  SELECT event_name, COUNT(*) AS vol, COUNT(DISTINCT user_pseudo_id) AS users,
    CAST(MAX(PARSE_DATE('%Y%m%d', event_date)) AS STRING) AS last_seen
  FROM \`${P}.analytics_511186310.events_*\`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 90 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY))
  GROUP BY event_name ORDER BY vol DESC`, 'mobile counts');
const mParams = await q(apac, `
  SELECT event_name, ep.key AS param_key, COUNT(*) AS n
  FROM \`${P}.analytics_511186310.events_*\`, UNNEST(event_params) ep
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 14 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY))
  GROUP BY event_name, param_key`, 'mobile params');

// ---------- derive ----------
function paramMap(rows) {
  const m = {};
  for (const r of rows) (m[r.event_name] ??= []).push({ k: r.param_key, n: Number(r.n) });
  for (const k of Object.keys(m)) m[k] = m[k].sort((a, b) => b.n - a.n).map((x) => x.k);
  return m;
}
const dParam = paramMap(dParams), mParam = paramMap(mParams);
const fmtParams = (keys) => !keys || !keys.length ? '' : keys.slice(0, 10).join(', ') + (keys.length > 10 ? ` (+${keys.length - 10} more)` : '');
const plat = {};
for (const r of dEvPlat) (plat[r.event_name] ??= { desktop: 0, mobile: 0, other: 0 })[r.plat_class] = Number(r.n);
const isD = (n) => (plat[n]?.desktop || 0) > 0, isM = (n) => (plat[n]?.mobile || 0) > 0;

const CAT = [
  [/onboarding/, 'Onboarding'],
  [/recovery|seed|mnemonic|password|backup|create_wallet|import|wallet_created|setup_wallet/, 'Wallet setup'],
  [/unlock|signin|sign_in|login|log_in|logout|sign_out|\bauth\b/, 'Auth'],
  [/(^|_)quest|(^|_)point|checkin|check_in|lottery|streak|(^|_)spin|(^|_)mission|reward|(^|_)earn|airdrop|referral|ref_code/, 'Herond Point'],
  [/swap/, 'Swap'],
  [/send|receive|transfer|withdraw|deposit/, 'Transfer'],
  [/portfolio|token|balance|asset|activity|account/, 'Portfolio'],
  [/download|install/, 'Acquisition'],
  [/dapp|browser|\btab\b|search|bookmark|shield|adblock|vpn|news|feed/, 'Browser / Features'],
  [/settings|profile|language|theme/, 'Settings'],
  [/notification|push/, 'Notification'],
  [/screen_view|user_engagement|session|first_open|^app_|os_update|firebase_campaign/, 'Engagement (auto)'],
];
const category = (n) => { for (const [re, c] of CAT) if (re.test(n)) return c; return 'Other'; };
function trigger(n) {
  if (/^view_/.test(n)) return 'Screen view'; if (/^click_/.test(n)) return 'Tap / click';
  if (/^toast_/.test(n)) return 'Toast shown'; if (/^select_/.test(n)) return 'Selection';
  if (/^open_/.test(n)) return 'Open'; if (/^(swipe|scroll|drag)_/.test(n)) return 'Gesture';
  if (/^notification_/.test(n)) return 'Notification';
  if (/^(screen_view|user_engagement|session_start|first_open|app_remove|app_clear_data|app_exception|app_update|os_update|firebase_campaign)$/.test(n)) return 'Auto (Firebase)';
  return '—';
}
function behavior(n) {
  const t = trigger(n);
  const s = n.replace(/^(view|click|toast|select|open|swipe|scroll|drag|notification)_/, '').replace(/_/g, ' ').trim();
  if (t === 'Screen view') return 'Views the ' + s.replace(/ screen$/, '') + ' screen';
  if (t === 'Tap / click') return 'Taps ' + s.replace(/ button$/, '');
  if (t === 'Toast shown') return 'Sees toast: ' + s;
  if (t === 'Selection') return 'Selects ' + s;
  if (t === 'Auto (Firebase)') return 'Firebase automatic event';
  if (t === 'Notification') return 'Notification: ' + s;
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : n;
}
function successFail(n, keys) {
  if (/_(success|succeeded|complete|completed|confirmed)(_|$)/.test(n)) return 'Success';
  if (/_(fail|failed|failure|error|reject|rejected|cancel|cancelled)(_|$)/.test(n)) {
    const rk = (keys || []).find((k) => /reason|error|message|code/i.test(k));
    return rk ? `Fail (${rk})` : 'Fail';
  }
  return '—';
}
const toRow = (ev, keys, both) => ({
  category: category(ev.event_name),
  event: ev.event_name,
  behavior: behavior(ev.event_name),
  params: fmtParams(keys),
  successFail: successFail(ev.event_name, keys),
  trigger: trigger(ev.event_name),
  vol: Number(ev.vol) || 0,
  lastSeen: ev.last_seen || '',
  both: both ? 'Yes' : '',
});
const bySort = (a, b) => (a.category < b.category ? -1 : a.category > b.category ? 1 : b.vol - a.vol);

const desktop = dCounts
  .filter((e) => isD(e.event_name) || (!isD(e.event_name) && !isM(e.event_name)))
  .map((e) => toRow(e, dParam[e.event_name], isD(e.event_name) && isM(e.event_name)))
  .sort(bySort);
const mobile = [
  ...mCounts.map((e) => toRow(e, mParam[e.event_name], false)),                                   // Firebase / GA4
  ...dCounts.filter((e) => isM(e.event_name)).map((e) => toRow(e, dParam[e.event_name], isD(e.event_name))), // product
].sort(bySort);
const through = [...dCounts, ...mCounts].map((e) => e.last_seen).filter(Boolean).sort().slice(-1)[0];

fs.writeFileSync(OUT, JSON.stringify({ through, columns: ['#', 'Phase', 'Prio', 'Design', 'Category', 'Event Name', 'Behavior', 'Parameters', 'Success / Fail (fail_reason)', 'Trigger', 'Vol (90d)', 'Last seen', 'Both platforms'], desktop, mobile }, null, 1));
console.log(`\nwrote ${path.relative(projectRoot, OUT)}  —  Desktop ${desktop.length} | Mobile ${mobile.length} | data through ${through}`);
