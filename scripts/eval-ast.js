#!/usr/bin/env node
import path from 'node:path';
import { ROOT } from '../src/config.js';
import { formatEvalReport, runAstEval } from '../src/eval/astEval.js';

const fixturesDir = path.join(ROOT, 'fixtures', 'ast');
const dataDir = path.join(ROOT, 'data');

const report = await runAstEval({ fixturesDir, dataDir });
console.log(formatEvalReport(report));
