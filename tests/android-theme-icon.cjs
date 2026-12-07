const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = ts.transpileModule(fs.readFileSync('src/services/appIcon.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

function loadIconService(native) {
  const result = {};
  vm.runInNewContext(source, {
    exports: result,
    console: { warn() {} },
    require(name) {
      if (name === '@/i18n') return { t: text => text };
      if (name === 'expo-constants') return { default: { expoVersion: null } };
      if (name === 'react-native') return { Platform: { OS: 'android' } };
      if (name === 'expo-awesome-app-icon') return native;
      throw Error(`Unexpected import: ${name}`);
    },
  });
  return result;
}

(async () => {
  const calls = [];
  let state = { installed: null, pending: 'honey', selected: 'honey', isPending: true };
  const native = {
    supportsAlternateIcons: () => true,
    getAvailableIcons: () => ['emerald', 'honey', 'sapphire', 'terracotta', 'graphite'],
    getAppIconState: () => state,
    async setAppIcon(...args) { calls.push(args); state = { installed: args[0], pending: null, selected: args[0], isPending: false }; },
  };
  const { applyThemeAppIcon } = loadIconService(native);
  assert.equal(await applyThemeAppIcon('emerald'), true);
  assert.deepEqual(calls[0], ['emerald'], 'Android must apply the launcher alias immediately');
  assert.equal(await applyThemeAppIcon('emerald'), true);
  assert.equal(calls.length, 1, 'The installed icon need not be changed again');

  state = { installed: 'emerald', pending: 'honey', selected: 'honey', isPending: true };
  assert.equal(await applyThemeAppIcon('emerald'), true);
  assert.deepEqual(calls[1], ['emerald'], 'A pending selection must be cleared when returning to the installed theme');
  assert.equal(await applyThemeAppIcon('rose'), true);
  assert.deepEqual(calls[2], [null]);

  const missing = loadIconService({ ...native, supportsAlternateIcons: () => false });
  assert.equal(await missing.applyThemeAppIcon('emerald'), false);
  console.log('PASS: Android theme icons apply immediately, clear pending choices, and report missing native aliases');
})().catch(error => { console.error(error); process.exitCode = 1; });
