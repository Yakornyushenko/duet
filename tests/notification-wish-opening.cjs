const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const result = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/retryNotificationLookup.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports: result, setTimeout, clearTimeout });

(async () => {
  const controller = new AbortController();
  let calls = 0;
  const wish = { id: 'new-wish' };
  const found = await result.retryNotificationLookup(async () => {
    calls++;
    if (calls === 1) return null;
    if (calls === 2) throw Error('session not ready');
    return wish;
  }, controller.signal, 4, 0);
  assert.equal(found, wish);
  assert.equal(calls, 3);

  let missingCalls = 0;
  assert.equal(await result.retryNotificationLookup(async () => { missingCalls++; return null; }, controller.signal, 3, 0), null);
  assert.equal(missingCalls, 3, 'A deleted wish eventually shows the unavailable state');

  const aborted = new AbortController();
  const pending = result.retryNotificationLookup(async () => null, aborted.signal, 4, 1000);
  setTimeout(() => aborted.abort(), 0);
  assert.equal(await pending, null, 'Navigation away stops retrying');

  const reminders = fs.readFileSync('src/context/ReminderContext.tsx', 'utf8');
  const screen = fs.readFileSync('app/wish.tsx', 'utf8');
  assert.match(reminders, /appInitializing \|\| !user \|\| !couple/);
  assert.match(reminders, /fromNotification: '1'/);
  assert.match(screen, /fromNotification \? retryNotificationLookup\(lookup, controller.signal\) : lookup\(\)/);
  console.log('PASS: push navigation waits for workspace and retries a newly added wish');
})().catch(error => { console.error(error); process.exitCode = 1; });
