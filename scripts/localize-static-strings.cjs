const ts = require('typescript');
const fs = require('fs');
const path = require('path');
const { walk, normalized } = require('./helpers/files.cjs');

const excluded = new Set([
  'app/privacy.tsx', 'app/auth.tsx', 'app/daily-question.tsx', 'app/question-detail.tsx',
  'app/(tabs)/more.tsx', 'app/(tabs)/_layout.tsx',
  'src/components/QuestionCard.tsx', 'src/components/IntimateQuestionSettings.tsx',
]);
const files = [...walk('app'), ...walk('src')].filter(file => /\.[jt]sx?$/.test(file)
  && !excluded.has(normalized(file)) && !normalized(file).startsWith('src/i18n/')
  && !normalized(file).startsWith('src/data/'));
for (const file of files) {
  let source = fs.readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const changes = [];
  function hasFunctionAncestor(node) {
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (ts.isFunctionLike(parent) || ts.isClassLike(parent)) return true;
      if (ts.isSourceFile(parent)) return false;
    }
    return false;
  }
  function visit(node) {
    if (!hasFunctionAncestor(node)) { ts.forEachChild(node, visit); return; }
    if (ts.isJsxText(node)) {
      const raw = node.getText(ast);
      const key = raw.trim().replace(/\s+/g, ' ');
      if (/[А-Яа-яЁё]/.test(key)) {
        const before = !raw.includes('\n') && /^\s/.test(raw) ? ' ' : '';
        const after = !raw.includes('\n') && /\s$/.test(raw) ? ' ' : '';
        const expression = `t(${JSON.stringify(key)})`;
        changes.push({ start: node.getStart(ast), end: node.getEnd(), value: `{${before || after ? `${JSON.stringify(before)} + ${expression} + ${JSON.stringify(after)}` : expression}}` });
      }
      return;
    }
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && /[А-Яа-яЁё]/.test(node.text)) {
      const parent = node.parent;
      if (ts.isJsxAttribute(parent) && parent.initializer === node) {
        changes.push({ start: node.getStart(ast), end: node.getEnd(), value: `{t(${JSON.stringify(node.text)})}` });
        return;
      }
      if (ts.isPropertyAssignment(parent) && parent.name === node) return;
      if (ts.isCallExpression(parent) && ['t', 'label'].includes(parent.expression.getText(ast))) return;
      changes.push({ start: node.getStart(ast), end: node.getEnd(), value: `t(${JSON.stringify(node.text)})` });
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  if (!changes.length) continue;
  for (const change of changes.sort((a, b) => b.start - a.start))
    source = source.slice(0, change.start) + change.value + source.slice(change.end);
  source = `import { t } from '@/i18n';\n` + source;
  fs.writeFileSync(file, source, 'utf8');
  console.log(file, changes.length);
}
