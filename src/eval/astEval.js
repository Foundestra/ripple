// AST extraction eval harness. Loads fixtures/ast/*, runs the current
// changed-symbol extractor, and scores exact set match against expected.json.
// Comparison keys: file, language, kind, name, change, service.

import fs from 'node:fs';
import path from 'node:path';
import { parseDiff, buildChangedSymbols, languageOf } from '../adapters/static/changedSymbols.js';
import { loadTreeSitterParse } from '../adapters/static/staticImports.js';
import { loadCatalog } from '../adapters/catalog.js';

export const SYMBOL_FIELDS = ['file', 'language', 'kind', 'name', 'change', 'service', 'old_name'];

export function symbolKey(symbol) {
  return SYMBOL_FIELDS.map((field) => String(symbol?.[field] ?? '')).join('\0');
}

export function normalizeSymbol(raw, catalog) {
  const file = raw.file || raw.path || '';
  const change = raw.change || '';
  return {
    file,
    language: raw.language || languageOf(file) || '',
    kind: raw.kind || '',
    name: raw.name || '',
    change,
    service: raw.service ?? catalog?.serviceForPath(file) ?? '',
    old_name: change === 'renamed' ? raw.old_name || raw.oldName || '' : '',
  };
}

export function compareSymbolSets(extracted, expected) {
  const left = new Set((extracted || []).map(symbolKey));
  const right = new Set((expected || []).map(symbolKey));
  if (left.size !== right.size) return false;
  for (const key of left) {
    if (!right.has(key)) return false;
  }
  return true;
}

export function listAstFixtures(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => fs.existsSync(path.join(dir, name, 'expected.json')))
    .sort()
    .map((id) => loadAstFixture(dir, id));
}

export function loadAstFixture(dir, id) {
  const fixtureDir = path.join(dir, id);
  const expected = JSON.parse(fs.readFileSync(path.join(fixtureDir, 'expected.json'), 'utf8'));
  const diff = fs.readFileSync(path.join(fixtureDir, 'diff.patch'), 'utf8');
  const metaPath = path.join(fixtureDir, 'meta.json');
  const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : { id };
  return { id, dir: fixtureDir, diff, expected, meta };
}

function readSide(fixtureDir, side, filePath) {
  const full = path.join(fixtureDir, side, filePath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
}

// Runs the #10 extractor. Missing parsers, unsupported languages, and absent
// after-trees yield an empty or partial set rather than throwing, so the
// harness stays runnable before experiment 1 fixes npm ci.
export async function extractFixtureSymbols(fixture, { parse, catalog }) {
  const diffFiles = parseDiff(fixture.diff);
  const sourceFor = (filePath) =>
    readSide(fixture.dir, 'after', filePath) ?? readSide(fixture.dir, 'before', filePath);
  const beforeFor = (filePath) => readSide(fixture.dir, 'before', filePath);
  const built = buildChangedSymbols({ diffFiles, sourceFor, beforeFor, parse });
  return {
    symbols: (built.symbols || []).map((s) => normalizeSymbol(s, catalog)),
    failures: built.failures || [],
    analyzed: built.analyzed || 0,
  };
}

export function scoreResults(results) {
  const total = results.length;
  const matched = results.filter((r) => r.pass).length;
  const percent = total === 0 ? 0 : (matched / total) * 100;
  return { total, matched, percent };
}

export function scoreNonEmptyResults(results) {
  return scoreResults((results || []).filter((r) => (r.expected || []).length > 0));
}

const AST_FIXTURE_SETS = {
  tuning: ['fixtures', 'ast'],
  ast: ['fixtures', 'ast'],
  holdout: ['fixtures', 'ast-holdout'],
  'ast-holdout': ['fixtures', 'ast-holdout'],
  holdout2: ['fixtures', 'ast-holdout-2'],
  'ast-holdout-2': ['fixtures', 'ast-holdout-2'],
};

export function resolveAstFixturesDir(root, setName = 'tuning') {
  const key = String(setName || 'tuning').trim().toLowerCase();
  const parts = AST_FIXTURE_SETS[key];
  if (!parts) {
    throw new Error(`unknown AST eval set "${setName}"; use tuning, holdout, or holdout2`);
  }
  return path.join(root, ...parts);
}

export function formatPercent(percent) {
  return `${percent.toFixed(1)}%`;
}

export async function runAstEval({
  fixturesDir,
  dataDir,
  parse = undefined,
  catalog = undefined,
} = {}) {
  const fixtures = listAstFixtures(fixturesDir);
  const loadedCatalog = catalog ?? loadCatalog(dataDir);
  const loadedParse = parse === undefined ? await loadTreeSitterParse() : parse;
  const results = [];
  for (const fixture of fixtures) {
    const extracted = await extractFixtureSymbols(fixture, { parse: loadedParse, catalog: loadedCatalog });
    const expected = (fixture.expected.symbols || []).map((s) => normalizeSymbol(s, loadedCatalog));
    const pass = compareSymbolSets(extracted.symbols, expected);
    results.push({
      id: fixture.id,
      pass,
      extracted: extracted.symbols,
      expected,
      failures: extracted.failures,
    });
  }
  return {
    results,
    score: scoreResults(results),
    nonEmptyScore: scoreNonEmptyResults(results),
    parserAvailable: !!loadedParse,
  };
}

export function formatEvalReport({ results, score, nonEmptyScore, parserAvailable }) {
  const lines = [];
  if (!parserAvailable) {
    lines.push('note: Tree-sitter parser unavailable; Java/Python fixtures extract an empty set until native bindings install.');
  }
  for (const result of results) {
    lines.push(`${result.pass ? 'PASS' : 'FAIL'} ${result.id}`);
    if (!result.pass) {
      lines.push(`  expected: ${JSON.stringify(result.expected)}`);
      lines.push(`  extracted: ${JSON.stringify(result.extracted)}`);
    }
  }
  lines.push(`AST exact match: ${formatPercent(score.percent)} (${score.matched}/${score.total})`);
  const nonempty = nonEmptyScore ?? scoreNonEmptyResults(results);
  lines.push(
    `AST exact match (expected ≥1 symbol): ${formatPercent(nonempty.percent)} (${nonempty.matched}/${nonempty.total})`,
  );
  return lines.join('\n');
}
