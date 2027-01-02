import { createHash } from 'node:crypto';
import { languageOf } from './changedSymbols.js';
import { buildProtoIndex, importsOfProto, resolveTarget } from './protoResolver.js';

// Cold-path static adapter. Parses Java and Python imports plus proto imports,
// maps them to services through the catalog, and returns static edges. Runtime
// edges always win on collision. Static edges are never classified as hard.
// Source interface matches the other graph sources: fetch() -> { edges, capturedAt, source }.

export const CIRCUIT_BREAKER_RATIO = 0.1;
export const STATIC_PROTOCOL = 'static';

// Native bindings are optional. Returns a parse(text, language) function, or null when unavailable.
const GRAMMAR_LOADERS = [
  ['java', 'tree-sitter-java', (mod) => mod.default],
  ['python', 'tree-sitter-python', (mod) => mod.default],
  ['go', 'tree-sitter-go', (mod) => mod.default],
  ['javascript', 'tree-sitter-javascript', (mod) => mod.default],
  ['typescript', 'tree-sitter-typescript', (mod) => mod.default.typescript],
  ['csharp', 'tree-sitter-c-sharp', (mod) => mod.default],
  ['cpp', 'tree-sitter-cpp', (mod) => mod.default],
  ['ruby', 'tree-sitter-ruby', (mod) => mod.default],
  ['rust', 'tree-sitter-rust', (mod) => mod.default],
  ['kotlin', 'tree-sitter-kotlin', (mod) => mod.default],
  ['php', 'tree-sitter-php', (mod) => mod.default.php],
];

export async function loadTreeSitterParse() {
  try {
    const TS = await import('tree-sitter');
    const Parser = TS.default;
    const parsers = {};
    const grammars = {};
    for (const [language, pkg, pick] of GRAMMAR_LOADERS) {
      try {
        const mod = await import(pkg);
        const parser = new Parser();
        parser.setLanguage(pick(mod));
        parsers[language] = parser;
        grammars[language] = pkg;
      } catch {
        // Optional until that language is converted; Java/Python stay required below.
      }
    }
    if (!parsers.java || !parsers.python) return null;
    const parse = (text, language) => {
      if (!parsers[language]) throw new Error(`no Tree-sitter grammar loaded for ${language}`);
      const tree = parsers[language].parse(text);
      const root = toNormalized(tree.rootNode);
      root.hasError = typeof tree.rootNode.hasError === 'function' ? tree.rootNode.hasError() : !!tree.rootNode.hasError;
      return root;
    };
    parse.treeSitterLanguages = Object.keys(parsers);
    parse.grammars = grammars;
    return parse;
  } catch {
    return null;
  }
}

function firstNamed(node, types) {
  for (const child of node.namedChildren || node.children || []) {
    if (types.includes(child.type)) return child;
  }
  return null;
}

function declaratorName(node) {
  if (!node) return null;
  if (['identifier', 'field_identifier', 'type_identifier', 'destructor_name'].includes(node.type)) return node.text;
  const nested = node.childForFieldName?.('declarator') || firstNamed(node, ['identifier', 'field_identifier', 'function_declarator', 'pointer_declarator', 'reference_declarator']);
  return nested ? declaratorName(nested) : null;
}

export function definitionName(node) {
  const named = node.childForFieldName?.('name');
  if (named?.text) return named.text;
  if (node.type === 'impl_item') {
    const ty = node.childForFieldName?.('type');
    if (ty?.text) return ty.text.replace(/^r#/, '');
  }
  if (node.type === 'function_definition' || node.type === 'declaration') {
    const fromDecl = declaratorName(node.childForFieldName?.('declarator'));
    if (fromDecl) return fromDecl;
  }
  if (node.type === 'function_declaration' || node.type === 'class_declaration' || node.type === 'object_declaration') {
    const id = firstNamed(node, ['simple_identifier', 'type_identifier', 'identifier']);
    if (id?.text) return id.text;
  }
  return null;
}

function receiverTypeOf(node) {
  const receiver = node.childForFieldName?.('receiver');
  if (receiver) {
    const stack = [receiver];
    while (stack.length) {
      const cur = stack.pop();
      if (cur.type === 'type_identifier') return cur.text;
      for (const child of cur.namedChildren || cur.children || []) stack.push(child);
    }
  }
  if (node.type === 'function_declaration') {
    const kids = node.namedChildren || [];
    const nameIdx = kids.findIndex((c) => c.type === 'simple_identifier');
    const recv = kids.find((c, i) => c.type === 'user_type' && nameIdx !== -1 && i < nameIdx);
    if (recv) {
      const id = (recv.namedChildren || []).find((c) => c.type === 'type_identifier');
      return id?.text || recv.text;
    }
  }
  return null;
}

export function toNormalized(node) {
  return {
    type: node.type,
    name: definitionName(node),
    receiverType: receiverTypeOf(node),
    text: node.text,
    startLine: node.startPosition.row + 1,
    endLine: node.endPosition.row + 1,
    children: (node.children || []).map(toNormalized),
  };
}

// Module specs imported by a normalized Java or Python tree.
export function importsOf(root, language) {
  const out = [];
  const walk = (node) => {
    if (language === 'java' && node.type === 'import_declaration') {
      const m = node.text?.match(/^import\s+(?:static\s+)?([\w.*]+)/);
      if (m) out.push(m[1]);
    } else if (language === 'python' && node.type === 'import_statement') {
      for (const part of (node.text || '').replace(/^import\s+/, '').split(',')) {
        const mod = part.trim().split(/\s+as\s+/)[0];
        if (mod) out.push(mod);
      }
    } else if (language === 'python' && node.type === 'import_from_statement') {
      const m = node.text?.match(/^from\s+([\w.]+)\s+import/);
      if (m) out.push(m[1]);
    }
    for (const child of node.children || []) walk(child);
  };
  walk(root);
  return out;
}

export function createMemoryCache() {
  const map = new Map();
  return {
    get: (key) => map.get(key),
    set: (key, value) => map.set(key, value),
    size: () => map.size,
  };
}

const sha1 = (text) => createHash('sha1').update(text).digest('hex');

// files: [{ path, text }]. parse: see loadTreeSitterParse. cache: per-file incremental cache keyed by path and content hash.
export function analyzeStatic({ files, catalog, parse = null, cache = null }) {
  const repoPaths = new Set(files.map((f) => f.path));
  const protoIndex = buildProtoIndex(files.filter((f) => f.path.endsWith('.proto')));
  const edges = new Map();
  const unresolved = [];
  let analyzed = 0;
  let failed = 0;
  let cacheHits = 0;

  for (const f of files) {
    const isProto = f.path.endsWith('.proto');
    const language = isProto ? 'proto' : languageOf(f.path);
    if (!language) continue;
    analyzed++;

    const key = `${f.path}@${sha1(f.text)}`;
    let specs = cache?.get(key);
    if (specs) {
      cacheHits++;
    } else {
      if (isProto) {
        specs = importsOfProto(f.text);
      } else {
        if (!parse) {
          failed++;
          continue;
        }
        let root = null;
        try {
          root = parse(f.text, language);
        } catch {
          root = null;
        }
        if (!root || root.hasError) {
          failed++;
          continue;
        }
        specs = importsOf(root, language);
      }
      cache?.set(key, specs);
    }

    const from = catalog.serviceForPath(f.path);
    for (const spec of specs) {
      const target = resolveTarget(spec, { language, repoPaths, protoIndex });
      if (!target.resolved) {
        unresolved.push({ from: f.path, spec, conservative: true });
        continue;
      }
      const to = catalog.serviceForPath(target.path);
      if (!from || !to || from === to) continue;
      const k = `${from}->${to}`;
      if (!edges.has(k)) {
        edges.set(k, { from, to, protocol: STATIC_PROTOCOL, calls_per_min: null, error_rate: null, last_seen: null, origin: 'static', dependency_types: new Set(), evidence: [] });
      }
      const edge = edges.get(k);
      edge.dependency_types.add(isProto ? 'contract' : 'shared_code');
      edge.evidence.push({ file: f.path, target: target.path });
    }
  }

  const ratio = analyzed ? failed / analyzed : 0;
  return {
    edges: [...edges.values()].map((e) => ({ ...e, dependency_types: [...e.dependency_types].sort() })),
    unresolved,
    analyzed,
    failed,
    parse_failure_ratio: Math.round(ratio * 1000) / 1000,
    incomplete: ratio > CIRCUIT_BREAKER_RATIO,
    cache_hits: cacheHits,
  };
}

// Runtime edges are authoritative. Static edges only fill gaps. Returns a new list; inputs are not mutated.
export function mergeGraphs(runtimeEdges, staticEdges) {
  const runtime = new Set(runtimeEdges.map((e) => `${e.from}->${e.to}`));
  const additions = staticEdges.filter((e) => !runtime.has(`${e.from}->${e.to}`));
  return { edges: [...runtimeEdges, ...additions], added: additions.length, deduped: staticEdges.length - additions.length };
}

export class StaticImportsSource {
  name = 'static';
  constructor({ files, catalog, parse = null, cache = null, fullCache = null, sha = null, now = () => new Date().toISOString() }) {
    this.files = files;
    this.catalog = catalog;
    this.parse = parse;
    this.cache = cache;
    this.fullCache = fullCache;
    this.sha = sha;
    this.now = now;
  }

  // Full-result cache per commit SHA. Incomplete results are never cached, because a missing parser may be the cause.
  async fetch() {
    const fullKey = this.sha ? `full:${this.sha}` : null;
    const cached = fullKey ? this.fullCache?.get(fullKey) : undefined;
    if (cached) return { ...cached, cache: 'full' };
    const result = analyzeStatic({ files: this.files, catalog: this.catalog, parse: this.parse, cache: this.cache });
    const out = { ...result, capturedAt: this.now(), source: 'static' };
    if (fullKey && !out.incomplete) this.fullCache?.set(fullKey, out);
    return { ...out, cache: 'miss' };
  }
}
