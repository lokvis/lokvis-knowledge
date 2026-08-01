import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { parse } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const MODULES = [
  { dir: 'formats', schema: 'format.schema.json', idPrefix: 'format' },
  { dir: 'platforms', schema: 'platform.schema.json', idPrefix: 'platform' },
  { dir: 'compatibility', schema: 'compatibility.schema.json', idPrefix: 'compat' },
  { dir: 'benchmarks', schema: 'benchmark.schema.json', idPrefix: 'benchmark' },
  { dir: 'taxonomy', schema: 'taxonomy.schema.json', idPrefix: 'taxonomy' },
  { dir: 'references', schema: 'reference.schema.json', idPrefix: 'ref' },
];

// Facts-only static guard: opinion-like keys are forbidden anywhere in data
const FORBIDDEN_KEYS = ['recommended', 'bestfor', 'shoulduse', 'preferred', 'avoid', 'advice'];

// Facts-only static guard: opinion superlatives in free-text fields (notes/changes)
const OPINION_RE = /\b(best|worst|ideal for|perfect for|great for|excellent|amazing|should use|avoid using)\b/i;

const STALE_MONTHS = 12;

function loadDataFile(path) {
  const raw = readFileSync(path, 'utf8');
  return path.endsWith('.json') ? JSON.parse(raw) : parse(raw);
}

function scanForbiddenKeys(obj, path, file, errors) {
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => scanForbiddenKeys(v, `${path}[${i}]`, file, errors));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEYS.includes(k.toLowerCase().replace(/-/g, ''))) {
        errors.push(`${file}: forbidden opinion key "${k}" at ${path} (Facts-only rule)`);
      }
      scanForbiddenKeys(v, `${path}.${k}`, file, errors);
    }
  }
}

function scanOpinionLanguage(obj, path, file, errors) {
  if (typeof obj === 'string') {
    const m = OPINION_RE.exec(obj);
    if (m) errors.push(`${file}: opinion language "${m[1]}" at ${path} (Facts-only rule)`);
  } else if (Array.isArray(obj)) {
    obj.forEach((v, i) => scanOpinionLanguage(v, `${path}[${i}]`, file, errors));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'notes' || k === 'changes') scanOpinionLanguage(v, `${path}.${k}`, file, errors);
    }
  }
}

/**
 * Run validation against a data root directory.
 * @param {object} opts
 * @param {string} opts.dataRoot - absolute path to the data root (contains formats/, platforms/, ...)
 * @param {string} [opts.schemaRoot] - absolute path to schemas/ dir (defaults to repo schemas/)
 * @returns {{errors: string[], warnings: string[], records: Array<{mod: string, file: string, doc: object}>}}
 */
export function runValidation({ dataRoot, schemaRoot }) {
  schemaRoot = schemaRoot ?? join(root, 'schemas');
  // Fresh AJV instance per call — schemas carry $id and AJV caches by id,
  // so reusing a module-level instance would throw on the second call.
  const ajv = new Ajv2020.default({ allErrors: true, allowUnionTypes: true });
  addFormats.default(ajv);
  const errors = [];
  const warnings = [];
  const allIds = new Map(); // id -> file
  const records = [];

  // ── Pass 1: schema validation + collect IDs ─────────────────────
  for (const mod of MODULES) {
    const dataDir = join(dataRoot, mod.dir);
    if (!existsSync(dataDir)) continue;
    const schema = JSON.parse(readFileSync(join(schemaRoot, mod.schema), 'utf8'));
    const validate = ajv.compile(schema);
    const files = readdirSync(dataDir).filter((f) => /\.(ya?ml|json)$/.test(f) && !f.startsWith('.'));
    for (const f of files) {
      const rel = `${mod.dir}/${f}`;
      let doc;
      try {
        doc = loadDataFile(join(dataDir, f));
      } catch (e) {
        errors.push(`${rel}: parse error - ${e.message}`);
        continue;
      }
      if (!validate(doc)) {
        for (const e of validate.errors) {
          errors.push(`${rel}: ${e.instancePath || '/'} ${e.message}`);
        }
        continue;
      }
      // id ↔ filename consistency (benchmarks exempt: dated filenames)
      const slug = basename(f).replace(/\.(ya?ml|json)$/, '');
      if (mod.dir !== 'benchmarks' && doc.id !== `${mod.idPrefix}:${slug}`) {
        errors.push(`${rel}: id "${doc.id}" does not match filename (expected ${mod.idPrefix}:${slug})`);
      }
      if (allIds.has(doc.id)) {
        errors.push(`${rel}: duplicate id "${doc.id}" (also in ${allIds.get(doc.id)})`);
      }
      allIds.set(doc.id, rel);
      scanForbiddenKeys(doc, '$', rel, errors);
      records.push({ mod: mod.dir, file: rel, doc });
    }
  }

  // ── Pass 2: cross-reference checks ──────────────────────────────
  const taxonomies = new Map(); // taxonomy id -> Set(keys)
  for (const r of records.filter((r) => r.mod === 'taxonomy')) {
    taxonomies.set(r.doc.id, new Set(r.doc.terms.map((t) => t.key)));
  }

  function checkRef(id, file, what) {
    if (!allIds.has(id)) errors.push(`${file}: ${what} "${id}" is not registered`);
  }
  function checkTaxonomy(taxId, key, file, what) {
    const set = taxonomies.get(taxId);
    if (!set) {
      errors.push(`${file}: taxonomy "${taxId}" missing (needed for ${what})`);
    } else if (!set.has(key)) {
      errors.push(`${file}: ${what} "${key}" not in ${taxId}`);
    }
  }

  for (const { mod, file, doc } of records) {
    for (const s of doc.sources ?? []) checkRef(s, file, 'source');

    if (mod === 'formats') {
      checkTaxonomy('taxonomy:domains', doc.domain, file, 'domain');
      for (const k of Object.keys(doc.features)) {
        checkTaxonomy('taxonomy:feature-keys', k, file, 'feature key');
      }
    }
    if (mod === 'platforms') {
      checkTaxonomy('taxonomy:platform-categories', doc.category, file, 'category');
      for (const spec of doc.specs) {
        for (const fmt of spec.acceptedFormats) checkRef(fmt, file, `spec "${spec.key}" acceptedFormat`);
      }
      const latest = doc.changelog[doc.changelog.length - 1];
      if (latest.specVersion !== doc.specVersion) {
        errors.push(`${file}: specVersion "${doc.specVersion}" not matched by last changelog entry "${latest.specVersion}"`);
      }
    }
    if (mod === 'compatibility') {
      checkTaxonomy('taxonomy:domains', doc.domain, file, 'domain');
      const envs = new Set(doc.environments.map((e) => e.env));
      for (const e of doc.environments) checkTaxonomy('taxonomy:env-keys', e.env, file, 'environment');
      for (const entry of doc.entries) {
        checkRef(entry.subject, file, 'entry subject');
        for (const env of Object.keys(entry.support)) {
          if (!envs.has(env)) errors.push(`${file}: entry ${entry.subject} uses env "${env}" not declared in environments`);
        }
      }
    }
    if (mod === 'benchmarks') {
      checkRef(doc.corpus.sourceRef, file, 'corpus sourceRef');
      for (const r of doc.results) {
        if (r.from) checkRef(r.from, file, 'result.from');
        if (r.to) checkRef(r.to, file, 'result.to');
      }
    }

    // stale review warning (non-blocking)
    if (doc.reviewedAt) {
      const age = (Date.now() - Date.parse(doc.reviewedAt)) / (30.44 * 24 * 3600 * 1000);
      if (age > STALE_MONTHS) warnings.push(`${file}: reviewedAt ${doc.reviewedAt} is stale (> ${STALE_MONTHS} months)`);
    }

    // Facts-only: opinion language lint (notes/changelog strings)
    scanOpinionLanguage(doc, '$', file, errors);
  }

  return { errors, warnings, records };
}

// ── CLI entrypoint ──────────────────────────────────────────────
const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  // Allow --dir <path> to override the data root (used by tests/validate.test.mjs)
  const dirArgIdx = process.argv.indexOf('--dir');
  const dataRoot = dirArgIdx >= 0 ? process.argv[dirArgIdx + 1] : join(root, 'data');

  const { errors, warnings, records } = runValidation({ dataRoot });

  for (const w of warnings) console.warn(`WARN  ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`ERROR ${e}`);
    console.error(`\nValidation failed: ${errors.length} error(s), ${warnings.length} warning(s), ${records.length} record(s).`);
    process.exit(1);
  }
  console.log(`Validation passed: ${records.length} record(s), ${warnings.length} warning(s).`);
}
