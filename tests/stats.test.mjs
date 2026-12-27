import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createStats} from '../server/stats.mjs';

test('台灣時間跨月、跨週，重送與多回練習分別去重', t => {
  let now = Date.parse('2026-01-31T15:59:59Z');
  const stats = createStats(':memory:', () => now);
  t.after(() => stats.close());
  const visitor = randomUUID();
  const event = {visitor, event:randomUUID(), questions:20};
  const expect = (weekly, monthly, sessions, questions) =>
    assert.deepEqual(stats.summary(), {since:'2026-01-31', weekly, monthly, sessions, questions});
  expect(0,0,0,0);
  stats.record(event);
  stats.record(event);
  stats.record({...event, event:randomUUID(), questions:10});
  expect(1,1,2,30);
  now += 1000;
  expect(1,0,2,30);
  stats.record(event);
  expect(1,0,2,30);
  stats.record({...event, visitor:randomUUID(), event:randomUUID()});
  expect(2,1,3,50);
  now += 86400000;
  expect(0,1,3,50);
  stats.record({...event, event:randomUUID()});
  expect(1,2,4,70);
});

test('拒收個人資料、作答內容、非法識別碼或題數', t => {
  const stats = createStats(':memory:');
  t.after(() => stats.close());
  const data = {visitor:randomUUID(),event:randomUUID(),questions:10};
  for (const extra of [{name:'A'},{answers:[]},{score:90},{visitor:'name'},{questions:-1},{event:null}]) {
    assert.throws(() => stats.record({...data,...extra}),TypeError);
  }
  assert.equal(stats.summary().sessions,0);
});
