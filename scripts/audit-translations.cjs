const ts = require('typescript');
const fs = require('node:fs');
const { walk, normalized } = require('./helpers/files.cjs');

const dictionary = fs.readFileSync('src/i18n/ruToEn.ts', 'utf8');
const translationAst = ts.createSourceFile('ruToEn.ts', dictionary, ts.ScriptTarget.Latest, true);
const keys = new Set();
function collect(node) {
  if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.name) && ts.isStringLiteral(node.initializer)) {
    keys.add(node.name.text);
  }
  ts.forEachChild(node, collect);
}
collect(translationAst);

const findings = [];
const russian = /[\u0400-\u04ff]/;
for (const file of [...walk('app'), ...walk('src')].filter(file => /\.[jt]sx?$/.test(file)
  && !normalized(file).startsWith('src/i18n/') && !normalized(file).endsWith('/privacyEn.ts'))) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  function report(node, message) {
    const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    findings.push(`${normalized(file)}:${line}: ${message}`);
  }
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 't'
      && node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])
      && !keys.has(node.arguments[0].text)) {
      report(node, `missing English translation for ${JSON.stringify(node.arguments[0].text)}`);
    }
    if (ts.isJsxText(node) && russian.test(node.text.trim())) report(node, 'untranslated JSX text');
    if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)
      && russian.test(node.initializer.text)) report(node, 'untranslated JSX attribute');
    if (ts.isJsxExpression(node) && node.expression && ts.isStringLiteral(node.expression)
      && russian.test(node.expression.text)) report(node, 'untranslated JSX expression');
    ts.forEachChild(node, visit);
  }
  visit(source);
}

if (findings.length) {
  console.error(findings.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Translation audit passed (${keys.size} catalog entries checked).`);
}
