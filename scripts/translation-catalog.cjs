const ts = require('typescript');
const fs = require('fs');
const path = require('path');
const { walk, normalized } = require('./helpers/files.cjs');


const files = [...walk('app'), ...walk('src'), ...walk('supabase/functions')]
  .filter(file => /\.(tsx?|jsx?)$/.test(file) && !normalized(file).endsWith('/privacyEn.ts'));
const values = new Map();
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  function visit(node) {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node)) {
      const value = ts.isJsxText(node) ? node.getText(ast).trim().replace(/\s+/g, ' ') : node.text;
      if (/[А-Яа-яЁё]/.test(value)) {
        if (!values.has(value)) values.set(value, []);
        values.get(value).push(`${file}:${ast.getLineAndCharacterOfPosition(node.pos).line + 1}`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
}
const catalog = [...values].map(([ru, locations], id) => ({ id, ru, locations }));
fs.writeFileSync('scripts/translation-catalog.json', JSON.stringify(catalog, null, 2), 'utf8');
console.log(`${catalog.length} distinct Russian strings in ${files.length} source files`);
