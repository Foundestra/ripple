#!/usr/bin/env node
import path from 'node:path';
import { ROOT } from '../src/config.js';
import { formatEvalReport, resolveAstFixturesDir, runAstEval } from '../src/eval/astEval.js';

function parseSetName(argv) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--set') return argv[i + 1] || '';
    if (arg.startsWith('--set=')) return arg.slice('--set='.length);
  }
  if (process.env.AST_EVAL_SET) return process.env.AST_EVAL_SET;
  return 'tuning';
}

const setName = parseSetName(process.argv.slice(2));
const fixturesDir = resolveAstFixturesDir(ROOT, setName);
const dataDir = path.join(ROOT, 'data');

const report = await runAstEval({ fixturesDir, dataDir });
console.log(`set: ${setName} (${fixturesDir})`);
console.log(formatEvalReport(report));
