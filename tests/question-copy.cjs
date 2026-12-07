const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { createI18nStub } = require('./helpers/i18n.cjs');

const i18n = createI18nStub();
const result = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/i18n/questionCopy.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports: result, require: name => {
  assert.equal(name, '@/i18n');
  return i18n;
} });

const state = { active: false, time: '19:30', preferences: { enabled: true } };
const item = { answered_count: 1, cancelled: false, skipped: false, revealed: false };
assert.match(result.questionSettingsDescription(state), /[\u0400-\u04ff]/);
assert.match(result.questionScheduleLabel(state), /19:30/);
assert.match(result.missingQuestionMessage(state, null), /[\u0400-\u04ff]/);
assert.match(result.historyAnswerStatus(item), /[\u0400-\u04ff]/);
i18n.setTranslationLanguage('en');
assert.match(result.questionSettingsDescription(state), /Waiting for your partner/);
assert.equal(result.questionScheduleLabel(state), 'Shared time: 19:30');
assert.match(result.missingQuestionMessage(state, null), /both enable questions/);
assert.equal(result.historyToggleLabel(true), 'Hide question history');
assert.equal(result.historyAnswerStatus(item), '1 of 2 answers');
assert.equal(result.answerButtonLabel(false, null), 'Answer');
console.log('PASS: centralized question copy updates in Russian and English');
