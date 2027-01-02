// Done-when gate (a)/(d): every supported language must extract symbols through
// that language's Tree-sitter grammar, not regex/brace/indent text matching.
// Reported during the loop; required to pass only at the end of the run.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChangedSymbols,
  parseDiff,
  resetExtractionTrace,
  extractionTrace,
  treeSitterLanguages,
} from '../src/adapters/static/changedSymbols.js';
import { loadTreeSitterParse } from '../src/adapters/static/staticImports.js';

const LANGUAGES = [
  {
    language: 'java',
    grammar: 'tree-sitter-java',
    file: 'Sample.java',
    textName: 'TextOnly',
    treeName: 'FromTree',
    nodeType: 'method_declaration',
    source: 'class Sample {\n  void TextOnly() {\n    int x = 1;\n  }\n}\n',
  },
  {
    language: 'python',
    grammar: 'tree-sitter-python',
    file: 'sample.py',
    textName: 'text_only',
    treeName: 'from_tree',
    nodeType: 'function_definition',
    source: 'def text_only():\n    x = 1\n',
  },
  {
    language: 'go',
    grammar: 'tree-sitter-go',
    file: 'sample.go',
    textName: 'TextOnly',
    treeName: 'FromTree',
    nodeType: 'function_declaration',
    source: 'package sample\nfunc TextOnly() {\n  x := 1\n}\n',
  },
  {
    language: 'javascript',
    grammar: 'tree-sitter-javascript',
    file: 'sample.js',
    textName: 'textOnly',
    treeName: 'fromTree',
    nodeType: 'function_declaration',
    source: 'function textOnly() {\n  const x = 1;\n}\n',
  },
  {
    language: 'typescript',
    grammar: 'tree-sitter-typescript',
    file: 'sample.ts',
    textName: 'textOnly',
    treeName: 'fromTree',
    nodeType: 'function_declaration',
    source: 'function textOnly() {\n  const x = 1;\n}\n',
  },
  {
    language: 'csharp',
    grammar: 'tree-sitter-c-sharp',
    file: 'Sample.cs',
    textName: 'TextOnly',
    treeName: 'FromTree',
    nodeType: 'method_declaration',
    source: 'class Sample {\n  public void TextOnly() {\n    int x = 1;\n  }\n}\n',
  },
  {
    language: 'cpp',
    grammar: 'tree-sitter-cpp',
    file: 'sample.cpp',
    textName: 'TextOnly',
    treeName: 'FromTree',
    nodeType: 'function_definition',
    source: 'class Sample {\n  void TextOnly() {\n    int x = 1;\n  }\n};\n',
  },
  {
    language: 'ruby',
    grammar: 'tree-sitter-ruby',
    file: 'sample.rb',
    textName: 'text_only',
    treeName: 'from_tree',
    nodeType: 'method',
    source: 'def text_only\n  x = 1\nend\n',
  },
  {
    language: 'rust',
    grammar: 'tree-sitter-rust',
    file: 'sample.rs',
    textName: 'text_only',
    treeName: 'from_tree',
    nodeType: 'function_item',
    source: 'fn text_only() {\n    let x = 1;\n}\n',
  },
  {
    language: 'kotlin',
    grammar: 'tree-sitter-kotlin',
    file: 'sample.kt',
    textName: 'textOnly',
    treeName: 'fromTree',
    nodeType: 'function_declaration',
    source: 'fun textOnly() {\n  val x = 1\n}\n',
  },
  {
    language: 'php',
    grammar: 'tree-sitter-php',
    file: 'sample.php',
    textName: 'textOnly',
    treeName: 'fromTree',
    nodeType: 'function_definition',
    source: '<?php\nfunction textOnly() {\n  $x = 1;\n}\n',
  },
];

function stubTree(nodeType, name) {
  return {
    type: 'program',
    hasError: false,
    startLine: 1,
    endLine: 20,
    children: [{ type: nodeType, name, startLine: 1, endLine: 20, children: [] }],
  };
}

function diffFor(file) {
  return parseDiff(
    `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n@@ -2,1 +2,1 @@\n-  old\n+  changed\n`,
  );
}

const loadedParse = await loadTreeSitterParse();

for (const spec of LANGUAGES) {
  test(`fallback guard: ${spec.language} extracts through ${spec.grammar}, not text matching`, () => {
    assert.ok(loadedParse, 'Tree-sitter parse function must load');
    assert.ok(
      (loadedParse.treeSitterLanguages || []).includes(spec.language),
      `${spec.language} must load grammar ${spec.grammar}`,
    );
    assert.equal(loadedParse.grammars?.[spec.language], spec.grammar);
    assert.ok(treeSitterLanguages().includes(spec.language), `${spec.language} must be in TREE_SITTER_LANGUAGES`);

    const realRoot = loadedParse(spec.source, spec.language);
    assert.equal(realRoot.hasError, false, `${spec.language} grammar must parse the sample`);
    assert.ok(realRoot.type, `${spec.language} grammar must return a syntax tree`);

    const parseCalls = [];
    const stubParse = (text, language) => {
      parseCalls.push(language);
      return stubTree(spec.nodeType, spec.treeName);
    };
    stubParse.treeSitterLanguages = [spec.language];
    stubParse.grammars = { [spec.language]: spec.grammar };

    resetExtractionTrace();
    const out = buildChangedSymbols({
      diffFiles: diffFor(spec.file),
      sourceFor: () => spec.source,
      parse: stubParse,
    });

    assert.ok(parseCalls.includes(spec.language), `${spec.language} extraction must call the Tree-sitter parse path`);
    assert.ok(extractionTrace.length > 0, `${spec.language} must record an extraction path`);
    assert.ok(
      extractionTrace.every((entry) => entry.language !== spec.language || entry.backend === 'tree-sitter'),
      `${spec.language} must not use scanDefinitions`,
    );
    const names = out.symbols.map((s) => s.name);
    assert.ok(
      names.includes(spec.treeName),
      `${spec.language} must emit the syntax-tree name ${spec.treeName}, got ${JSON.stringify(names)}`,
    );
    assert.equal(
      names.includes(spec.textName),
      false,
      `${spec.language} must not emit the source-text name ${spec.textName} when the tree says otherwise`,
    );
  });
}
