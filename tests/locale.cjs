const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { createI18nStub } = require('./helpers/i18n.cjs');

const code = ts.transpileModule(fs.readFileSync('src/context/LocaleContext.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

async function scenario(failRead, failWrite) {
  const state = [];
  let index = 0;
  let pendingEffect;
  let mounted = false;
  const context = { Provider: 'LocaleProvider' };
  const react = {
    createContext: () => context,
    useContext: () => null,
    useState(initial) {
      const slot = index++;
      if (!(slot in state)) state[slot] = initial;
      return [state[slot], value => { state[slot] = value; }];
    },
    useEffect(effect) { if (!mounted && !pendingEffect) pendingEffect = effect; },
    useRef(initial) { return { current: initial }; },
  };
  const saved = [];
  const warnings = [];
  const storage = {
    async getItem() { if (failRead) throw Error('read unavailable'); return 'ru'; },
    async setItem(key, value) { if (failWrite) throw Error('write unavailable'); saved.push([key, value]); },
  };
  const i18n = createI18nStub();
  const exports = {};
  vm.runInNewContext(code, {
    exports,
    console: { warn: (...args) => warnings.push(args) },
    require(name) {
      if (name === 'react') return react;
      if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }) };
      if (name === '@react-native-async-storage/async-storage') return storage;
      if (name === '@/context/AppContext') return { useApp: () => ({ user: null }) };
      if (name === '@/lib/supabase') return { supabase: null };
      if (name === 'react-native') return { AppState: { addEventListener: () => ({ remove() {} }) }, Platform: { OS: 'web' } };
      if (name === '@/lib/languageSync') return { createLanguageSync() { throw Error('No user should sync'); } };
      if (name === '@/i18n') return i18n;
      throw Error(`Unexpected dependency ${name}`);
    },
  });
  const child = { type: 'ProfileScreen', draft: 'unsaved name' };
  function render() { index = 0; return exports.LocaleProvider({ children: child }); }
  assert.equal(render(), null);
  mounted = true;
  pendingEffect();
  await new Promise(resolve => setImmediate(resolve));
  const before = render();
  assert.equal(before.props.children, child);
  assert.equal(before.props.value.language, 'ru');
  await before.props.value.setLanguage('en');
  const after = render();
  assert.equal(after.props.children, child, 'Switching language preserves the mounted child and its draft');
  assert.equal(after.props.value.language, 'en');
  assert.equal(i18n.t('Профиль'), 'Profile');
  assert.equal(after.props.value.storageWarning, failWrite);
  assert.equal(saved.length, failWrite ? 0 : 1);
  assert.equal(warnings.length, Number(failRead) + Number(failWrite));
}

(async () => {
  await scenario(false, false);
  await scenario(true, false);
  await scenario(false, true);
  console.log('PASS: locale switch preserves children; read fallback and write warning are handled');
})().catch(error => { console.error(error); process.exitCode = 1; });
