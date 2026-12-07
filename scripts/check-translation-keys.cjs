const ts = require('typescript');
const fs = require('fs');
const path = require('path');
const { walk, normalized } = require('./helpers/files.cjs');
const catalog = new Set(JSON.parse(fs.readFileSync('scripts/translation-catalog.json', 'utf8')).map(item => item.ru));
const missing = new Map();
for (const file of [...walk('app'), ...walk('src')].filter(x => /\.[jt]sx?$/.test(x) && !normalized(x).startsWith('src/i18n/'))) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 't' && node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) {
      const key = node.arguments[0].text;
      if (!catalog.has(key)) missing.set(key, `${file}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
console.log([...missing].map(([key, location]) => `${location} ${key}`).join('\n'));
console.log(`${missing.size} keys missing`);
if (missing.size) process.exitCode = 1;
