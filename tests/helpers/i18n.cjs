const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const catalog = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/i18n/ruToEn.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports: catalog });

function createI18nStub(initialLanguage = 'ru') {
  let language = initialLanguage;
  return {
    setTranslationLanguage(next) { language = next; },
    t(ru) { return language === 'en' ? catalog.translations[ru] ?? ru : ru; },
    isEnglish() { return language === 'en'; },
    localizedDateLocale() { return language === 'en' ? 'en-US' : 'ru-RU'; },
  };
}

module.exports = { createI18nStub };
