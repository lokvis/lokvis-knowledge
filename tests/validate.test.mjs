// Negative tests for scripts/validate.mjs — each fixture is a single violating
// data file overlaid on tests/fixtures/_base/ (a minimal valid data root).
// Verifies that every validation rule is exercised by at least one fixture.
// Run: node --test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { runValidation } from '../scripts/validate.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const baseDir = join(root, 'tests/fixtures/_base');

/**
 * Each fixture: overlay <name>/ on top of _base/, run validation,
 * assert that the expected error substring appears in the errors array.
 *
 * Coverage target (per 03-task-breakdown.md W2.4):
 *   opinion key, hyphenated opinion key, broken source ref,
 *   taxonomy-unregistered key, id≠filename, partial-missing-notes,
 *   specVersion↔changelog mismatch, duplicate id, schema-missing-required,
 *   compat-undeclared-env.
 */
const FIXTURES = [
  { name: 'opinion-key', expectError: 'forbidden opinion key "recommended"' },
  { name: 'opinion-key-hyphenated', expectError: 'forbidden opinion key "best-for"' },
  { name: 'broken-source', expectError: 'source "ref:nonexistent" is not registered' },
  { name: 'taxonomy-unregistered-key', expectError: 'feature key "foo" not in taxonomy:feature-keys' },
  { name: 'id-filename-mismatch', expectError: 'id "format:wrong" does not match filename' },
  { name: 'partial-missing-notes', expectError: "must have required property 'notes'" },
  { name: 'specversion-changelog-mismatch', expectError: 'specVersion "2026.01" not matched by last changelog entry "2026.02"' },
  { name: 'duplicate-id', expectError: 'duplicate id "format:webp"' },
  { name: 'schema-missing-required', expectError: "must have required property 'name'" },
  { name: 'compat-undeclared-env', expectError: 'uses env "edge" not declared in environments' },
  { name: 'platform-acceptedformat-broken', expectError: 'spec "post" acceptedFormat "format:nonexistent" is not registered' },
  { name: 'compat-subject-broken', expectError: 'entry subject "format:nonexistent" is not registered' },
];

for (const { name, expectError } of FIXTURES) {
  test(`fixture: ${name}`, () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'lokvis-validate-'));
    try {
      cpSync(baseDir, tempDir, { recursive: true });
      cpSync(join(root, 'tests/fixtures', name), tempDir, { recursive: true });
      const { errors } = runValidation({ dataRoot: tempDir });
      const found = errors.some((e) => e.includes(expectError));
      assert.ok(
        found,
        `expected error containing "${expectError}" not found in:\n  ${errors.join('\n  ')}`
      );
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
}

test('seed data (real data/) has zero validation errors', () => {
  const { errors } = runValidation({ dataRoot: join(root, 'data') });
  assert.equal(
    errors.length,
    0,
    `seed data must be valid — found ${errors.length} error(s):\n  ${errors.join('\n  ')}`
  );
});
