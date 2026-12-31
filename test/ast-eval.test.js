import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../src/config.js';
import {
  compareSymbolSets,
  formatEvalReport,
  listAstFixtures,
  runAstEval,
  scoreResults,
  symbolKey,
} from '../src/eval/astEval.js';

const fixturesDir = path.join(ROOT, 'fixtures', 'ast');
const dataDir = path.join(ROOT, 'data');

test('symbolKey and compareSymbolSets require an exact match on the six label fields', () => {
  const a = { file: 'a.py', language: 'python', kind: 'function', name: 'f', change: 'modified', service: 'ad' };
  const b = { ...a };
  const c = { ...a, change: 'added' };
  assert.equal(symbolKey(a), symbolKey(b));
  assert.equal(compareSymbolSets([a], [b]), true);
  assert.equal(compareSymbolSets([a], [c]), false);
  assert.equal(compareSymbolSets([], []), true);
  assert.equal(compareSymbolSets([a], []), false);
});

test('scoreResults reports matched count and percentage', () => {
  const score = scoreResults([{ pass: true }, { pass: false }, { pass: true }, { pass: true }]);
  assert.equal(score.matched, 3);
  assert.equal(score.total, 4);
  assert.equal(score.percent, 75);
});

test('listAstFixtures loads every DRAFT fixture with a diff and expected symbols array', () => {
  const fixtures = listAstFixtures(fixturesDir);
  assert.ok(fixtures.length >= 39, `expected about 24 real + 15 synthetic fixtures, got ${fixtures.length}`);
  const real = fixtures.filter((f) => f.meta.source === 'pull_request');
  const synthetic = fixtures.filter((f) => f.meta.source === 'synthetic');
  assert.equal(real.length, 24);
  assert.ok(synthetic.length >= 15);
  for (const fixture of fixtures) {
    assert.equal(fixture.expected.status, 'DRAFT');
    assert.ok(Array.isArray(fixture.expected.symbols));
    assert.ok(fixture.diff.includes('diff --git '));
  }
  assert.ok(fs.existsSync(path.join(fixturesDir, 'LABELS.md')));
});

test('runAstEval scores a tiny fixture directory with a stub parser', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ast-eval-'));
  const fixtureDir = path.join(dir, 'stub-java');
  fs.mkdirSync(path.join(fixtureDir, 'after', 'src', 'ad'), { recursive: true });
  fs.writeFileSync(
    path.join(fixtureDir, 'diff.patch'),
    'diff --git a/src/ad/Ad.java b/src/ad/Ad.java\n--- a/src/ad/Ad.java\n+++ b/src/ad/Ad.java\n@@ -1,3 +1,3 @@\n class Ad {\n-  void old() {}\n+  void ping() {}\n }\n',
  );
  fs.writeFileSync(path.join(fixtureDir, 'after', 'src', 'ad', 'Ad.java'), 'class Ad {\n  void ping() {}\n}\n');
  fs.writeFileSync(
    path.join(fixtureDir, 'expected.json'),
    JSON.stringify({
      status: 'DRAFT',
      symbols: [{ file: 'src/ad/Ad.java', language: 'java', kind: 'method', name: 'ping', change: 'modified', service: 'ad' }],
    }),
  );

  const parse = () => ({
    type: 'program',
    hasError: false,
    startLine: 1,
    endLine: 3,
    children: [
      {
        type: 'class_declaration',
        name: 'Ad',
        startLine: 1,
        endLine: 3,
        children: [{ type: 'method_declaration', name: 'ping', startLine: 2, endLine: 2, children: [] }],
      },
    ],
  });

  const report = await runAstEval({
    fixturesDir: dir,
    dataDir,
    parse,
    catalog: { serviceForPath: (p) => (p.startsWith('src/ad/') ? 'ad' : null) },
  });
  // The stub extractor does not emit `change`, so exact match fails until the adapter grows that field.
  assert.equal(report.results.length, 1);
  assert.equal(report.results[0].extracted.some((s) => s.name === 'ping'), true);
  const text = formatEvalReport(report);
  assert.match(text, /AST exact match: /);
});

test('runAstEval can score the checked-in fixtures without throwing', async () => {
  const report = await runAstEval({ fixturesDir, dataDir, parse: null });
  assert.equal(report.results.length, listAstFixtures(fixturesDir).length);
  assert.ok(report.score.total > 0);
  assert.equal(typeof report.score.percent, 'number');
});
