const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const exported = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/languageSync.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports: exported, setTimeout, clearTimeout });

async function settled() { await new Promise(resolve => setImmediate(resolve)); }
(async () => {
  const calls = [];
  const errors = [];
  let releaseFirst;
  let attempts = 0;
  const sync = exported.createLanguageSync(async (language) => {
    calls.push(language);
    if (++attempts === 1) await new Promise(resolve => { releaseFirst = resolve; });
    if (attempts === 2) throw Error('network offline');
  }, error => errors.push(error.message), 100_000);

  sync.request('ru');
  sync.request('en');
  sync.request('ru');
  sync.request('en');
  assert.deepEqual(calls, ['ru'], 'Only one RPC can be in flight');
  releaseFirst();
  await settled();
  assert.deepEqual(calls, ['ru', 'en'], 'Only the latest choice follows the first RPC');
  assert.equal(sync.pending, 'en', 'A failed write remains pending');
  assert.deepEqual(errors, ['network offline']);
  sync.retry(); // App foreground or network restoration
  await settled();
  assert.deepEqual(calls, ['ru', 'en', 'en']);
  assert.equal(sync.pending, null);
  sync.dispose();
  console.log('PASS: language RPC serialization, latest value, failure and retry');
})().catch(error => { console.error(error); process.exitCode = 1; });
