// Changed-symbol detection. parseDiff maps unified-diff hunks to new-side line
// numbers; definitionsOf walks a normalized syntax tree; buildChangedSymbols
// intersects the two. Parse failures are counted, never silently dropped.
// Normalized node shape: { type, name, text?, startLine, endLine, hasError?, children }.

const LANGUAGES = {
  '.java': 'java',
  '.py': 'python',
  '.go': 'go',
  '.js': 'javascript',
  '.ts': 'typescript',
  '.cs': 'csharp',
  '.cpp': 'cpp',
  '.rb': 'ruby',
  '.rs': 'rust',
  '.kt': 'kotlin',
  '.php': 'php',
};
const TREE_SITTER_LANGUAGES = new Set(['java', 'python', 'go', 'javascript', 'typescript', 'csharp', 'cpp', 'ruby', 'rust', 'kotlin', 'php']);

// Done-when fallback guard: records whether each file used Tree-sitter or the
// regex/brace/indent scanner. Tests reset and read this; extraction itself is unchanged.
export const extractionTrace = [];
export function resetExtractionTrace() {
  extractionTrace.length = 0;
}
export function treeSitterLanguages() {
  return [...TREE_SITTER_LANGUAGES];
}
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
  go: new Map([
    ['function_declaration', 'function'],
    ['method_declaration', 'method'],
  ]),
  javascript: new Map([
    ['function_declaration', 'function'],
    ['generator_function_declaration', 'function'],
    ['method_definition', 'function'],
    ['class_declaration', 'class'],
  ]),
  typescript: new Map([
    ['function_declaration', 'function'],
    ['generator_function_declaration', 'function'],
    ['method_definition', 'function'],
    ['class_declaration', 'class'],
    ['abstract_class_declaration', 'class'],
  ]),
  csharp: new Map([
    ['class_declaration', 'class'],
    ['interface_declaration', 'interface'],
    ['struct_declaration', 'class'],
    ['record_declaration', 'class'],
    ['method_declaration', 'method'],
    ['constructor_declaration', 'constructor'],
  ]),
  cpp: new Map([
    ['class_specifier', 'class'],
    ['struct_specifier', 'class'],
    ['function_definition', 'function'],
  ]),
  ruby: new Map([
    ['class', 'class'],
    ['module', 'class'],
    ['method', 'function'],
    ['singleton_method', 'function'],
  ]),
  rust: new Map([
    ['struct_item', 'class'],
    ['enum_item', 'enum'],
    ['trait_item', 'interface'],
    ['impl_item', 'class'],
    ['function_item', 'function'],
  ]),
  kotlin: new Map([
    ['class_declaration', 'class'],
    ['object_declaration', 'class'],
    ['function_declaration', 'function'],
  ]),
  php: new Map([
    ['class_declaration', 'class'],
    ['interface_declaration', 'interface'],
    ['trait_declaration', 'class'],
    ['function_definition', 'function'],
    ['method_declaration', 'method'],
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

function lineEndByBraces(lines, startIdx) {
  let depth = 0;
  let seen = false;
  for (let i = startIdx; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === '{') {
        depth++;
        seen = true;
      } else if (ch === '}') {
        depth--;
      }
    }
    if (seen && depth <= 0) return i + 1;
  }
  return lines.length;
}

function lineEndByIndent(lines, startIdx) {
  const indent = lines[startIdx].match(/^\s*/)[0].length;
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const next = lines[i].match(/^\s*/)[0].length;
    if (next <= indent) return i;
  }
  return lines.length;
}

function scanDefinitions(text, language) {
  const lines = text.split('\n');
  const out = [];
  const classStack = [];
  const push = (kind, name, startIdx, endLine) => {
    const enclosing = classStack.length ? classStack[classStack.length - 1].name : '';
    const qualified = enclosing && (kind === 'method' || kind === 'function' || kind === 'class') ? `${enclosing}.${name}` : name;
    out.push({ name: qualified, kind, startLine: startIdx + 1, endLine });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    while (classStack.length && i + 1 > classStack[classStack.length - 1].endLine) classStack.pop();

    let m;
    if (language === 'go') {
      m = line.match(/^func\s+\(\s*\w+\s+\*?(\w+)\s*\)\s+(\w+)\s*\(/);
      if (m) {
        out.push({ name: `${m[1]}.${m[2]}`, kind: 'method', startLine: i + 1, endLine: lineEndByBraces(lines, i) });
        continue;
      }
      m = line.match(/^func\s+(\w+)\s*\(/);
      if (m) out.push({ name: m[1], kind: 'function', startLine: i + 1, endLine: lineEndByBraces(lines, i) });
    } else if (language === 'javascript' || language === 'typescript') {
      m = line.match(/^(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/);
      if (m) {
        out.push({ name: m[1], kind: 'function', startLine: i + 1, endLine: lineEndByBraces(lines, i) });
        continue;
      }
      m = line.match(/^module\.exports\.(\w+)\s*=/);
      if (m) {
        out.push({ name: m[1], kind: 'function', startLine: i + 1, endLine: lineEndByBraces(lines, i) });
        continue;
      }
      m = line.match(/^const\s+(\w+)\s*=\s*new\s+Proxy\b/);
      if (m) classStack.push({ name: m[1], endLine: lineEndByBraces(lines, i) });
      m = line.match(/^\s+(\w+)\s*\([^)]*\)\s*\{/);
      if (m && !['if', 'for', 'while', 'switch', 'catch', 'function'].includes(m[1])) {
        const enclosing = classStack.length ? classStack[classStack.length - 1].name : '';
        const kind = enclosing ? 'function' : 'function';
        const name = enclosing ? `${enclosing}.${m[1]}` : m[1];
        out.push({ name, kind, startLine: i + 1, endLine: lineEndByBraces(lines, i) });
      }
    } else if (language === 'csharp' || language === 'cpp' || language === 'kotlin') {
      m = line.match(/\b(?:class|struct)\s+(\w+)/);
      if (m) {
        const endLine = lineEndByBraces(lines, i);
        const enclosing = classStack.length ? classStack[classStack.length - 1].name : '';
        const name = enclosing ? `${enclosing}.${m[1]}` : m[1];
        out.push({ name, kind: 'class', startLine: i + 1, endLine });
        classStack.push({ name, endLine });
        continue;
      }
      m = line.match(/^\s*(?:public|private|protected|internal|override|async|static|virtual|fun|Status|void|int|Task<[^>]+>|[\w.<>,]+)\s+(\w+)\s*\(/);
      if (language === 'kotlin') m = line.match(/^\s*(?:fun)\s+(\w+)\s*\(/);
      if (language === 'cpp') m = line.match(/^\s*(?:Status|void|double|int)\s+(\w+)\s*\(/);
      if (m && !['if', 'for', 'while', 'switch'].includes(m[1])) {
        const kind = classStack.length ? 'method' : 'function';
        push(kind, m[1], i, lineEndByBraces(lines, i));
      }
    } else if (language === 'ruby') {
      m = line.match(/^\s*def\s+(\w+)/);
      if (m) out.push({ name: m[1], kind: 'function', startLine: i + 1, endLine: lineEndByIndent(lines, i) });
    } else if (language === 'rust') {
      m = line.match(/^\s*(?:pub\s+)?(?:async\s+)?fn\s+(\w+)\s*\(/);
      if (m) out.push({ name: m[1], kind: 'function', startLine: i + 1, endLine: lineEndByBraces(lines, i) });
    } else if (language === 'php') {
      m = line.match(/^\s*function\s+(\w+)\s*\(/);
      if (m) out.push({ name: m[1], kind: 'function', startLine: i + 1, endLine: lineEndByBraces(lines, i) });
    }
  }
  return out;
}

function isCommentOrBlank(line, language) {
  const t = line.trim();
  if (!t) return true;
  if (language === 'python' || language === 'ruby') return t.startsWith('#');
  if (language === 'php') return t.startsWith('#') || t.startsWith('//') || t.startsWith('/*') || t.startsWith('*');
  return t.startsWith('//') || t.startsWith('/*') || t.startsWith('*') || t.startsWith('*/');
}

function fileChangeIsCommentOnly(file, afterText, beforeText, language) {
  const afterLines = (afterText || '').split('\n');
  const beforeLines = (beforeText || '').split('\n');
  for (const n of file.changedLines) {
    if (afterLines[n - 1] == null || !isCommentOrBlank(afterLines[n - 1], language)) return false;
  }
  for (const n of file.removedLines || []) {
    if (beforeLines[n - 1] == null || !isCommentOrBlank(beforeLines[n - 1], language)) return false;
  }
  return file.changedLines.size + (file.removedLines?.size || 0) + file.removedAt.size > 0;
}

export function definitionsOf(root, language) {
  const kinds = DEFINITION_TYPES[language];
  if (!kinds) return [];
  const out = [];
  const walk = (node, enclosing, enclosingKind) => {
    const kind = kinds.get(node.type);
    let next = enclosing;
    let nextKind = enclosingKind;
    if ((language === 'javascript' || language === 'typescript') && node.type === 'variable_declarator' && node.name) {
      next = node.name;
      nextKind = 'object';
    }
    if (kind && node.name) {
      let resolvedKind = language === 'python' && kind === 'function' && enclosing ? 'method' : kind;
      let name = enclosing ? `${enclosing}.${node.name}` : node.name;
      if (language === 'go' && kind === 'method') {
        resolvedKind = 'method';
        name = node.receiverType ? `${node.receiverType}.${node.name}` : node.name;
      }
      if ((language === 'javascript' || language === 'typescript') && node.type === 'method_definition') {
        resolvedKind = enclosingKind === 'class' ? 'method' : 'function';
        name = enclosing ? `${enclosing}.${node.name}` : node.name;
      }
      if (language === 'cpp' && kind === 'function' && enclosing) {
        resolvedKind = 'method';
        name = `${enclosing}.${node.name}`;
      }
      if (language === 'ruby' && (node.type === 'method' || node.type === 'singleton_method')) {
        resolvedKind = enclosing ? 'method' : 'function';
        name = enclosing ? `${enclosing}.${node.name}` : node.name;
      }
      if (language === 'rust' && node.type === 'function_item') {
        resolvedKind = enclosing ? 'method' : 'function';
        name = enclosing ? `${enclosing}.${node.name}` : node.name;
      }
      if (language === 'rust' && node.type === 'impl_item') {
        resolvedKind = 'class';
        name = node.name;
      }
      if (language === 'kotlin' && node.type === 'function_declaration') {
        resolvedKind = enclosing ? 'method' : 'function';
        name = enclosing ? `${enclosing}.${node.name}` : node.name;
      }
      if (language === 'php' && node.type === 'method_declaration') {
        resolvedKind = 'method';
        name = enclosing ? `${enclosing}.${node.name}` : node.name;
      }
      if (language === 'php' && node.type === 'function_definition') {
        resolvedKind = 'function';
        name = node.name;
      }
      out.push({ name, kind: resolvedKind, startLine: node.startLine, endLine: node.endLine, text: node.text });
      if (resolvedKind === 'class' || resolvedKind === 'interface' || resolvedKind === 'enum') {
        next = name;
        nextKind = 'class';
      }
    }
    if ((language === 'javascript' || language === 'typescript') && node.type === 'assignment_expression') {
      const exported = exportedAssignmentName(node);
      if (exported) {
        const name = enclosing ? `${enclosing}.${exported}` : exported;
        out.push({ name, kind: 'function', startLine: node.startLine, endLine: node.endLine, text: node.text });
      }
    }
    for (const child of node.children || []) walk(child, next, nextKind);
  };
  walk(root, '', '');
  return out;
}

function exportedAssignmentName(node) {
  const left = (node.children || []).find((c) => c.type === 'member_expression');
  const text = left?.text || '';
  const m = text.match(/^(?:module\.)?exports\.([A-Za-z_$][\w$]*)$/);
  return m ? m[1] : null;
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
    const text = sourceFor(f.path);
    if (text == null) {
      failures.push({ path: f.path, reason: 'source unavailable' });
      continue;
    }
    const beforeText = beforeFor?.(f.path) ?? null;
    if (fileChangeIsCommentOnly(f, text, beforeText, language)) continue;
    const useTreeSitter = TREE_SITTER_LANGUAGES.has(language);
    extractionTrace.push({
      path: f.path,
      language,
      backend: useTreeSitter ? 'tree-sitter' : 'scanDefinitions',
    });
    if (useTreeSitter && !parse) {
      failures.push({ path: f.path, reason: 'parser unavailable' });
      continue;
    }
    let defs;
    let beforeDefs = [];
    let beforeNames = null;
    try {
      defs = useTreeSitter ? definitionsOf(parseRoot(parse, text, language), language) : scanDefinitions(text, language);
      if (beforeText != null) {
        beforeDefs = useTreeSitter ? definitionsOf(parseRoot(parse, beforeText, language), language) : scanDefinitions(beforeText, language);
        beforeNames = new Set(beforeDefs.map((d) => `${d.kind}:${d.name}`));
      }
    } catch (err) {
      failures.push({ path: f.path, reason: err.message });
      continue;
    }
    const afterNames = new Set(defs.map((d) => `${d.kind}:${d.name}`));
    const touched = [...f.changedLines, ...f.removedAt];
    const fileSymbols = [];
    for (const d of defs) {
      if (touched.some((l) => l >= d.startLine && l <= d.endLine)) {
        const change = beforeNames && !beforeNames.has(`${d.kind}:${d.name}`) ? 'added' : 'modified';
        fileSymbols.push({ path: f.path, language, name: d.name, kind: d.kind, change, startLine: d.startLine, endLine: d.endLine, text: d.text });
      }
    }
    for (const d of beforeDefs) {
      const key = `${d.kind}:${d.name}`;
      if (afterNames.has(key)) continue;
      if ([...(f.removedLines || [])].some((l) => l >= d.startLine && l <= d.endLine)) {
        fileSymbols.push({ path: f.path, language, name: d.name, kind: d.kind, change: 'removed', startLine: d.startLine, endLine: d.endLine, text: d.text });
      }
    }
    symbols.push(...applyRenames(fileSymbols));
  }
  return { symbols, analyzed, failures };
}

function shortName(name) {
  const parts = String(name || '').split('.');
  return parts[parts.length - 1];
}

function ownerName(name) {
  const i = String(name || '').lastIndexOf('.');
  return i === -1 ? '' : name.slice(0, i);
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renameBodyKey(def) {
  const short = shortName(def.name);
  if (!short) return def.text || '';
  return String(def.text || '').replace(new RegExp(`\\b${escapeRegExp(short)}\\b`, 'g'), '');
}

// Pair a removed definition with an added one of the same kind and owner when the
// bodies match after blanking the identifier. Emit renamed instead of remove+add.
function applyRenames(fileSymbols) {
  const added = fileSymbols.filter((s) => s.change === 'added');
  const removed = fileSymbols.filter((s) => s.change === 'removed');
  const usedAdded = new Set();
  const usedRemoved = new Set();
  const renamed = [];
  for (let r = 0; r < removed.length; r++) {
    const rem = removed[r];
    const remKey = renameBodyKey(rem);
    if (!remKey) continue;
    const matchIdx = added.findIndex((add, i) => (
      !usedAdded.has(i)
      && add.kind === rem.kind
      && ownerName(add.name) === ownerName(rem.name)
      && shortName(add.name) !== shortName(rem.name)
      && renameBodyKey(add) === remKey
    ));
    if (matchIdx === -1) continue;
    usedAdded.add(matchIdx);
    usedRemoved.add(r);
    const add = added[matchIdx];
    renamed.push({
      path: add.path,
      language: add.language,
      name: add.name,
      old_name: rem.name,
      kind: add.kind,
      change: 'renamed',
      startLine: add.startLine,
      endLine: add.endLine,
    });
  }
  const kept = fileSymbols.filter((s) => {
    if (s.change === 'added') return !usedAdded.has(added.indexOf(s));
    if (s.change === 'removed') return !usedRemoved.has(removed.indexOf(s));
    return true;
  }).map(({ text, ...rest }) => rest);
  return [...kept, ...renamed];
}
