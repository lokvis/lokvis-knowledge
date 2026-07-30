import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { compile } from 'json-schema-to-typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rootVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;

const MODULES = [
  { dir: 'formats', pkg: 'data-formats', schema: 'format.schema.json', type: 'FormatRecord' },
  { dir: 'platforms', pkg: 'data-platforms', schema: 'platform.schema.json', type: 'PlatformRecord' },
  { dir: 'compatibility', pkg: 'data-compatibility', schema: 'compatibility.schema.json', type: 'CompatibilityRecord' },
  { dir: 'benchmarks', pkg: 'data-benchmarks', schema: 'benchmark.schema.json', type: 'BenchmarkRecord' },
  { dir: 'taxonomy', pkg: 'data-taxonomy', schema: 'taxonomy.schema.json', type: 'TaxonomyRecord' },
];

// references are bundled into every package (sources resolution)
function loadDir(dir) {
  const abs = join(root, 'data', dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs)
    .filter((f) => /\.(ya?ml|json)$/.test(f) && !f.startsWith('.'))
    .map((f) => {
      const raw = readFileSync(join(abs, f), 'utf8');
      return f.endsWith('.json') ? JSON.parse(raw) : parse(raw);
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

// ── Type generation ─────────────────────────────────────────────
// Hand-written Reference type (bundled into every package, not a standalone module)
const REFERENCE_TYPE = `/**
 * Source registry entry. Bundled into every @lokvis/data-* package
 * so consumers can resolve \`sources\` / \`sourceRef\` without extra lookups.
 */
export interface ReferenceRecord {
  id: string;
  title: string;
  url: string;
  publisher: string;
  license?: string;
  accessedAt: string;
  kind: "spec" | "official-doc" | "dataset" | "internal";
}`;

// Hand-written KnowledgeBundle<T> wrapper matching build.mjs output shape
const BUNDLE_TYPE = `/**
 * Top-level shape emitted by \`scripts/build.mjs\` into \`dist/<module>.json\`.
 * @lokvis/data-* packages default-export a KnowledgeBundle<RecordType>.
 */
export interface KnowledgeBundle<TRecord> {
  module: string;
  version: string;
  recordCount: number;
  records: TRecord[];
  references: ReferenceRecord[];
}`;

// Hand-written SupportEntry with discriminated union for the schema's if-then rule
// (status=partial ⇒ notes required). Replaces the looser generated type.
const SUPPORT_ENTRY_TYPE = `/**
 * Per-environment support entry. Discriminated union enforces the schema's
 * if-then rule: status="partial" requires \`notes\`.
 */
export type SupportEntry =
  | { status: "supported" | "unsupported" | "unknown"; since?: string; notes?: string | null }
  | { status: "partial"; since?: string; notes: string | null };`;

/**
 * Generate the record type for a module from its JSON schema, then apply
 * hand-written overrides for fields the generator handles poorly
 * (propertyNames / if-then).
 */
async function generateRecordType(schemaFile, typeName) {
  const schemaPath = join(root, 'schemas', schemaFile);
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
  // Override the title so the generator emits our desired interface name
  schema.title = typeName;
  let src = await compile(schema, typeName, {
    bannerComment: '',
    additionalProperties: false,
    style: { singleQuote: false, semi: true },
  });

  // Rename top-level interface to typeName (generator may still emit schema-titlecased name)
  const titleFromSchema = schema.title; // already overridden
  // The library derives interface name from schema.title; with override this should match typeName.
  // Defensive: if the emitted interface name differs, rename it.
  const interfaceDecl = src.match(/export interface (\w+)/);
  if (interfaceDecl && interfaceDecl[1] !== typeName) {
    src = src.replace(new RegExp(`\\b${interfaceDecl[1]}\\b`, 'g'), typeName);
  }

  // Compatibility override: replace the generated inline support entry type
  // with the hand-written SupportEntry discriminated union.
  if (schemaFile === 'compatibility.schema.json') {
    src = src.replace(
      /\[k: string\]: \{[^}]*\};/g,
      '[k: string]: SupportEntry;'
    );
  }

  return src;
}

// ── Build loop ──────────────────────────────────────────────────
const references = loadDir('references');

for (const { dir, pkg, schema, type } of MODULES) {
  const records = loadDir(dir);
  const pkgDir = join(root, 'packages', pkg);
  const distDir = join(pkgDir, 'dist');
  mkdirSync(distDir, { recursive: true });

  const referencedIds = new Set(records.flatMap((r) => r.sources ?? []));
  // Also catch indirect refs (e.g. benchmark corpus.sourceRef, platform spec.acceptedFormats→format sources)
  // by string-matching reference ids anywhere in the serialized records.
  const bundleReferences = references.filter(
    (r) => referencedIds.has(r.id) || JSON.stringify(records).includes(r.id)
  );

  const bundle = {
    module: dir,
    version: rootVersion,
    recordCount: records.length,
    records,
    references: bundleReferences,
  };
  writeFileSync(join(distDir, `${dir}.json`), JSON.stringify(bundle, null, 2));

  // Generate dist/index.d.ts
  const recordTypeSrc = await generateRecordType(schema, type);
  const dtsParts = [
    `// Type definitions for @lokvis/${pkg}@${rootVersion}`,
    '// Generated by scripts/build.mjs from schemas/*.schema.json.',
    '// Hand-written overrides: ReferenceRecord, KnowledgeBundle<T>, SupportEntry.',
    '',
    REFERENCE_TYPE,
    '',
    BUNDLE_TYPE,
    '',
  ];
  if (schema === 'compatibility.schema.json') {
    dtsParts.push(SUPPORT_ENTRY_TYPE, '');
  }
  dtsParts.push(recordTypeSrc);
  writeFileSync(join(distDir, 'index.d.ts'), dtsParts.join('\n') + '\n');

  const pkgJson = {
    name: `@lokvis/${pkg}`,
    version: rootVersion,
    description: `Lokvis Knowledge - ${dir} (structured facts, CC BY 4.0)`,
    license: 'CC-BY-4.0',
    type: 'module',
    main: `./dist/${dir}.json`,
    types: './dist/index.d.ts',
    exports: {
      '.': {
        types: './dist/index.d.ts',
        default: `./dist/${dir}.json`,
      },
      './schema': './schemas/',
    },
    files: ['dist', 'schemas'],
    repository: { type: 'git', url: 'https://github.com/lokvis/lokvis-knowledge.git' },
    publishConfig: { access: 'public' },
  };
  writeFileSync(join(pkgDir, 'package.json'), JSON.stringify(pkgJson, null, 2) + '\n');
  cpSync(join(root, 'schemas'), join(pkgDir, 'schemas'), { recursive: true });
  console.log(`built @lokvis/${pkg}@${rootVersion} (${records.length} records, +index.d.ts)`);
}
