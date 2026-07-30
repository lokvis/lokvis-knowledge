// Stale review report — emits a markdown table of records whose reviewedAt
// exceeds STALE_MONTHS. Output goes to stdout (human-readable) and to
// --out <file> (markdown body for issue creation). Exit code is always 0;
// the caller (CI workflow) decides whether to open an issue.
//
// Reuses the same data-loading approach as validate.mjs but skips schema
// validation — this is a read-only reporting pass over already-validated data.

import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const MODULES = [
  { dir: 'formats', label: 'formats' },
  { dir: 'platforms', label: 'platforms' },
  { dir: 'compatibility', label: 'compatibility' },
  { dir: 'benchmarks', label: 'benchmarks' },
  { dir: 'taxonomy', label: 'taxonomy' },
  { dir: 'references', label: 'references' },
];

const STALE_MONTHS = 12;
const MS_PER_MONTH = 30.44 * 24 * 3600 * 1000;

function loadDataFile(path) {
  const raw = readFileSync(path, 'utf8');
  return path.endsWith('.json') ? JSON.parse(raw) : parse(raw);
}

const now = Date.now();
const stale = [];

for (const mod of MODULES) {
  const dataDir = join(root, 'data', mod.dir);
  if (!existsSync(dataDir)) continue;
  const files = readdirSync(dataDir).filter(
    (f) => /\.(ya?ml|json)$/.test(f) && !f.startsWith('.')
  );
  for (const f of files) {
    const rel = `data/${mod.dir}/${f}`;
    let doc;
    try {
      doc = loadDataFile(join(dataDir, f));
    } catch (e) {
      continue; // parse errors are validate.mjs's concern
    }
    if (!doc?.reviewedAt) continue;
    const ts = Date.parse(doc.reviewedAt);
    if (Number.isNaN(ts)) continue;
    const ageMonths = (now - ts) / MS_PER_MONTH;
    if (ageMonths > STALE_MONTHS) {
      stale.push({
        file: rel,
        id: doc.id ?? basename(f).replace(/\.(ya?ml|json)$/, ''),
        reviewedAt: doc.reviewedAt,
        ageMonths: Math.round(ageMonths * 10) / 10,
      });
    }
  }
}

// ── Console output (always) ─────────────────────────────────────
const yyyymm = new Date().toISOString().slice(0, 7);
const title = `Stale review report — ${yyyymm}`;

if (stale.length === 0) {
  console.log(`No stale records (all reviewedAt within ${STALE_MONTHS} months).`);
} else {
  console.log(`${stale.length} stale record(s) found:`);
  for (const s of stale) {
    console.log(`  ${s.id.padEnd(40)}  ${s.reviewedAt}  (${s.ageMonths} months)  ${s.file}`);
  }
}

// ── Markdown body for issue creation (--out <path>) ─────────────
const outArgIdx = process.argv.indexOf('--out');
const outPath = outArgIdx >= 0 ? process.argv[outArgIdx + 1] : null;
if (outPath) {
  const lines = [];
  lines.push(`Automated stale-review scan from \`${yyyymm}\`.`);
  lines.push('');
  lines.push(
    `Records below have not been reviewed in over ${STALE_MONTHS} months. Per the quarterly review SOP (docs/02-data-pipeline.md §6), please verify sources and bump \`reviewedAt\`, or close this issue if deferral is intentional.`
  );
  lines.push('');
  if (stale.length === 0) {
    lines.push('_No stale records this cycle — nothing to action._');
  } else {
    lines.push('| id | reviewedAt | age (months) | file |');
    lines.push('|---|---|---:|---|');
    for (const s of stale) {
      lines.push(`| \`${s.id}\` | ${s.reviewedAt} | ${s.ageMonths} | \`${s.file}\` |`);
    }
  }
  writeFileSync(outPath, lines.join('\n') + '\n');
  console.log(`\nWrote markdown report → ${outPath}`);
}

// Print the issue title on its own line for the workflow to capture
console.log(`\nISSUE_TITLE=${title}`);
