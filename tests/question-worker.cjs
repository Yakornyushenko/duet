const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

(async () => {
  let handler;
  const sent = [];
  const completed = [];
  const jobs = [
    { id: 'q', couple_id: 'pair', recipient_id: 'user', daily_question_id: 'intimate', message: 'DO NOT SEND RAW TEXT' },
    { id: 'cancelled', couple_id: 'pair', recipient_id: 'user', daily_question_id: 'cancelled', message: 'DO NOT SEND' },
    { id: 'wish', couple_id: 'pair', recipient_id: 'user', wish_id: 'wish-id', message: 'Желание обновлено' },
    { id: 'date', couple_id: 'pair', recipient_id: 'user', date_event_id: 'event-id', message: 'Партнёр · Добавлена дата: Концерт' },
  ];
  jobs.push({ id: 'english-date', couple_id: 'pair', recipient_id: 'english', date_event_id: 'english-event', message: jobs.find(job => job.id === 'date').message });
  jobs.push({ id: 'english-question', couple_id: 'pair', recipient_id: 'english', daily_question_id: 'english-intimate', message: 'DO NOT SEND RAW TEXT' });
  jobs.push({ id: 'english-wish', couple_id: 'pair', recipient_id: 'english', wish_id: 'english-wish-id', message: 'Аня · Добавлено желание: Книга' });
  const client = {
    async rpc(name, args) {
      if (name === 'enqueue_daily_questions') return { error: null };
      if (name === 'claim_wish_jobs') return { data: jobs };
      if (name === 'daily_question_delivery' && args.p_user === 'english') return { data: 'You have a new intimate question' };
      if (name === 'daily_question_delivery') return { data: args.p_id === 'cancelled' ? null : 'Для вас новый личный вопрос' };
      throw new Error(name);
    },
    from(table) {
      if (table === 'couple_members') {
        const query = { select() { return query; }, eq() { return query; }, async maybeSingle() { return { data: { user_id: 'user' } }; } };
        return query;
      }
      if (table === 'profiles') {
        const query = { select() { return query; }, eq(_column, id) { query.id = id; return query; }, async maybeSingle() { return { data: { preferred_language: query.id === 'english' ? 'en' : 'ru' }, error: null }; } };
        return query;
      }
      if (table === 'wish_devices') return { select() { return { async eq() { return { data: [{ token: 'ExpoPushToken[test]' }] }; } }; } };
      if (table === 'wish_jobs') return { update(values) { return { async eq(_, id) { assert.ok(values.completed_at); completed.push(id); return {}; } }; } };
      throw new Error(table);
    },
  };
  const code = ts.transpileModule(fs.readFileSync('supabase/functions/process-wish-jobs/index.ts','utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, {
    exports: {}, console, Response, AbortSignal, Date,
    Deno: { serve(fn) { handler = fn; }, env: { get(key) { return key === 'WISH_WORKER_SECRET' ? 'secret' : 'test'; } } },
    require() { return { createClient() { return client; } }; },
    async fetch(_, options) {
      const messages = JSON.parse(options.body); sent.push(...messages);
      return { ok: true, async json() { return { data: messages.map(() => ({ status: 'ok' })) }; } };
    },
  });
  assert.equal((await handler(new Request('https://test.invalid',{method:'POST'}))).status,401);
  assert.equal(sent.length,0);
  const response = await handler(new Request('https://test.invalid',{method:'POST',headers:{'x-wish-worker-secret':'secret'}}));
  assert.equal(response.status,200);
  assert.equal(sent.length,6);
  assert.equal(sent[0].body,'Для вас новый личный вопрос');
  assert.equal(sent[0].data.questionId,'intimate');
  assert.equal(sent[0].channelId,'daily-questions');
  assert.equal(sent[1].data.wishId,'wish-id');
  assert.equal(sent[1].channelId,'wish-updates');
  assert.equal(sent[2].data.eventId,'event-id');
  assert.equal(sent[2].channelId,'date-updates');
  assert.equal(sent[2].title,'Duet · Новая дата');
  assert.equal(sent[3].title, 'Duet · New date');
  assert.match(sent[3].body, /Date added/);
  assert.equal(sent[4].title, 'Duet · Question of the day');
  assert.equal(sent[4].body, 'You have a new intimate question');
  assert.match(sent[5].body, /Wish added/);
  assert.equal(completed.length,7);
  console.log('PASS: worker authorization, daily scheduling, consent recheck, question, wish and date delivery');
})().catch(error => { console.error(error); process.exitCode=1; });
