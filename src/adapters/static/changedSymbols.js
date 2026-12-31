// Changed-symbol detection. parseDiff maps unified-diff hunks to new-side line
// numbers; definitionsOf walks a normalized syntax tree; buildChangedSymbols
// intersects the two. Parse failures are counted, never silently dropped.
// Normalized node shape: { type, name, text?, startLine, endLine, hasError?, children }.

const LANGUAGES = { '.java': 'java', '.py': 'python' };
const DEFINITION_TYPES = {
  java: new Map([
    ['class_declaration', 'class'],
    ['interface_declaration', 'interface'],
    ['enum_declaration', 'enum'],
    ['method_declaration', 'method'],
    ['constructor_declaration', 'constructor'],
  ]),
  python: new Map([
    ['class_definition', 'class'],
    ['function_definition', 'function'],
  ]),
};

export function languageOf(filePath) {
  const dot = filePath.lastIndexOf('.');
  return dot === -1 ? null : LANGUAGES[filePath.slice(dot)] ?? null;
}

// Returns [{ path, changedLines:Set<newLine>, removedAt:Set<newLine> }].
// removedAt records the new-side position where lines were deleted, so a
// removal inside a definition still counts as a change to that definition.
export function parseDiff(text) {
  const files = [];
  let file = null;
  let inHunk = false;
  let newLine = 0;
  let oldLine = 0;
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) {
      const m = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
      file = { path: m ? m[2] : '', changedLines: new Set(), removedAt: new Set(), removedLines: new Set() };
      files.push(file);
      inHunk = false;
      continue;
    }
    if (!file) continue;
    if (!inHunk && line.startsWith('+++ ')) {
      const p = line.slice(4).replace(/^b\//, '');
      if (p !== '/dev/null') file.path = p;
      continue;
    }
    const h = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (h) {
      inHunk = true;
      oldLine = Number(h[1]);
      newLine = Number(h[2]);
      continue;
    }
    if (!inHunk) continue;
    const type = line[0];
    if (type === '+') {
      file.changedLines.add(newLine);
      newLine++;
    } else if (type === '-') {
      file.removedAt.add(newLine);
      file.removedLines.add(oldLine);
      oldLine++;
    } else if (type === ' ') {
      newLine++;
      oldLine++;
    }
  }
  return files;
}

export function definitionsOf(root, language) {
  const kinds = DEFINITION_TYPES[language];
  if (!kinds) return [];
  const out = [];
  const walk = (node, enclosing) => {
    const kind = kinds.get(node.type);
    let next = enclosing;
    if (kind && node.name) {
      const resolvedKind = language === 'python' && kind === 'function' && enclosing ? 'method' : kind;
      const name = enclosing ? `${enclosing}.${node.name}` : node.name;
      out.push({ name, kind: resolvedKind, startLine: node.startLine, endLine: node.endLine });
      if (resolvedKind === 'class' || resolvedKind === 'interface' || resolvedKind === 'enum') next = name;
    }
    for (const child of node.children || []) walk(child, next);
  };
  walk(root, '');
  return out;
}

function parseRoot(parse, text, language) {
  const root = parse(text, language);
  if (!root || root.hasError) throw new Error('parse error');
  return root;
}

// diffFiles: output of parseDiff. sourceFor(path) -> post-change text or null.
// beforeFor(path) -> pre-change text or null. parse(text, language) -> normalized root.
export function buildChangedSymbols({ diffFiles, sourceFor, beforeFor = null, parse }) {
  const symbols = [];
  const failures = [];
  let analyzed = 0;
  for (const f of diffFiles) {
    const language = languageOf(f.path);
    if (!language || f.changedLines.size + f.removedAt.size === 0) continue;
    analyzed++;
    if (!parse) {
      failures.push({ path: f.path, reason: 'parser unavailable' });
      continue;
    }
    const text = sourceFor(f.path);
    if (text == null) {
      failures.push({ path: f.path, reason: 'source unavailable' });
      continue;
    }
    let root;
    try {
      root = parseRoot(parse, text, language);
    } catch (err) {
      failures.push({ path: f.path, reason: err.message });
      continue;
    }
    let beforeNames = null;
    let beforeDefs = [];
    const beforeText = beforeFor?.(f.path);
    if (beforeText != null) {
      try {
        beforeDefs = definitionsOf(parseRoot(parse, beforeText, language), language);
        beforeNames = new Set(beforeDefs.map((d) => `${d.kind}:${d.name}`));
      } catch {
        beforeNames = null;
        beforeDefs = [];
      }
    }
    const afterNames = new Set(definitionsOf(root, language).map((d) => `${d.kind}:${d.name}`));
    const touched = [...f.changedLines, ...f.removedAt];
    for (const d of definitionsOf(root, language)) {
      if (touched.some((l) => l >= d.startLine && l <= d.endLine)) {
        const change = beforeNames && !beforeNames.has(`${d.kind}:${d.name}`) ? 'added' : 'modified';
        symbols.push({ path: f.path, language, name: d.name, kind: d.kind, change, startLine: d.startLine, endLine: d.endLine });
      }
    }
    for (const d of beforeDefs) {
      const key = `${d.kind}:${d.name}`;
      if (afterNames.has(key)) continue;
      if ([...(f.removedLines || [])].some((l) => l >= d.startLine && l <= d.endLine)) {
        symbols.push({ path: f.path, language, name: d.name, kind: d.kind, change: 'removed', startLine: d.startLine, endLine: d.endLine });
      }
    }
  }
  return { symbols, analyzed, failures };
}
