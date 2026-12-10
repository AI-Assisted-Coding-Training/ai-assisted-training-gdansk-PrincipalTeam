// Run with: node --test tests/room.test.js
// Tests the DOM-free core that index.html marks with "#7-core:start" / "#7-core:end".
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('/* #7-core:start');
const end = html.indexOf('/* #7-core:end */');
assert.ok(start !== -1 && end > start, 'core markers must exist in index.html');

const core = new Function(
  '"use strict";' + html.slice(start, end) +
  '\nreturn { isValidRoomId, generateRoomId, checkName, labelUsers, socketUrl, createConnection,' +
  ' RETRY_DELAY_MS, MAX_RETRIES, ATTEMPT_TIMEOUT_MS };'
)();

const { isValidRoomId, generateRoomId, checkName, labelUsers, socketUrl, createConnection } = core;

test('room ids: generated ids are valid and use the segment-dash-segment format', () => {
  const randomBytes = (n) => Array.from({ length: n }, (_, i) => i * 37 + 11);
  const id = generateRoomId(randomBytes);
  assert.match(id, /^[a-z0-9]{4}-[a-z0-9]{4}$/);
  assert.ok(isValidRoomId(id));
});

test('room ids: validation follows the API contract including the 128 character limit', () => {
  const seg = (n) => 'a'.repeat(n);
  const at128 = [seg(32), seg(32), seg(32), seg(29)].join('-');
  const at129 = [seg(32), seg(32), seg(32), seg(30)].join('-');
  assert.strictEqual(at128.length, 128);
  assert.ok(isValidRoomId(at128));
  assert.ok(!isValidRoomId(at129));
  assert.ok(isValidRoomId('xk29-4plm'));
  assert.ok(isValidRoomId('abcd'));
  for (const bad of ['', 'abc', 'XK29-4plm', 'xk29_4plm', '-xk29-4plm', 'xk29--4plm', 'xk29-4plm-', seg(33), null, undefined, 42]) {
    assert.ok(!isValidRoomId(bad), 'should reject ' + String(bad));
  }
});

test('names: empty or blank becomes Guest', () => {
  assert.deepStrictEqual(checkName(''), { ok: true, name: 'Guest', isGuest: true });
  assert.deepStrictEqual(checkName('   '), { ok: true, name: 'Guest', isGuest: true });
  assert.deepStrictEqual(checkName(undefined), { ok: true, name: 'Guest', isGuest: true });
});

test('names: trimmed, 32 characters allowed, 33 rejected with the too-long message', () => {
  assert.deepStrictEqual(checkName('  Alex  '), { ok: true, name: 'Alex', isGuest: false });
  assert.strictEqual(checkName('a'.repeat(32)).ok, true);
  assert.strictEqual(checkName(' ' + 'a'.repeat(32) + ' ').ok, true);
  const tooLong = checkName('a'.repeat(33));
  assert.strictEqual(tooLong.ok, false);
  assert.strictEqual(tooLong.error, 'Display name must be 32 characters or fewer.');
});

test('labels: duplicates are numbered in snapshot order, unique names untouched', () => {
  const users = [
    { id: 'u1', name: 'Alex' },
    { id: 'u2', name: 'Bo' },
    { id: 'u3', name: 'Alex' },
    { id: 'u4', name: 'Alex' }
  ];
  assert.deepStrictEqual(labelUsers(users).map((u) => u.label), ['Alex 1', 'Bo', 'Alex 2', 'Alex 3']);
  assert.deepStrictEqual(labelUsers(users.slice(1, 3)).map((u) => u.label), ['Bo', 'Alex']);
  assert.deepStrictEqual(labelUsers([]), []);
});

test('socket url: encodes name, adds the deck only when given', () => {
  assert.strictEqual(
    socketUrl('xk29-4plm', 'A&B C', 'fibonacci'),
    'wss://planning-poker-backend-ymq7.onrender.com/ws?room=xk29-4plm&name=A%26B%20C&deck=fibonacci'
  );
  assert.ok(!socketUrl('xk29-4plm', 'Alex', null).includes('deck'));
});

// ---- connection controller, driven by a fake clock and fake sockets ----

function harness() {
  const clock = { now: 0, timers: [], nextId: 1 };
  const sockets = [];
  const log = { status: [], welcomed: [], states: [], errors: [], giveUp: [], wakes: 0 };

  class FakeSocket {
    constructor() { this.closed = false; sockets.push(this); }
    close() { this.closed = true; }
    receive(obj) { if (this.onmessage) this.onmessage({ data: JSON.stringify(obj) }); }
    drop() { if (this.onclose) this.onclose({ code: 1006 }); }
  }

  const conn = createConnection({
    openSocket: () => new FakeSocket(),
    wake: () => { log.wakes++; },
    setTimer: (fn, ms) => { const id = clock.nextId++; clock.timers.push({ id, at: clock.now + ms, fn }); return id; },
    clearTimer: (id) => { clock.timers = clock.timers.filter((t) => t.id !== id); },
    retryDelay: core.RETRY_DELAY_MS,
    maxRetries: core.MAX_RETRIES,
    attemptTimeout: core.ATTEMPT_TIMEOUT_MS,
    onStatus: (k) => log.status.push(k),
    onWelcome: (id) => log.welcomed.push(id),
    onState: (s) => log.states.push(s),
    onServerError: (m) => log.errors.push(m),
    onGiveUp: (r) => log.giveUp.push(r)
  });

  function advance(ms) {
    const target = clock.now + ms;
    for (;;) {
      const due = clock.timers.filter((t) => t.at <= target).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!due) break;
      clock.timers = clock.timers.filter((t) => t !== due);
      clock.now = due.at;
      due.fn();
    }
    clock.now = target;
  }

  return { conn, sockets, log, advance };
}

const last = (arr) => arr[arr.length - 1];

test('connection: welcome then state reach the handlers and stop the attempt timeout', () => {
  const h = harness();
  h.conn.start();
  assert.strictEqual(h.sockets.length, 1);
  h.sockets[0].receive({ type: 'state', hostId: 'u1', users: [] });
  assert.strictEqual(h.log.states.length, 0, 'state before welcome is ignored');
  h.sockets[0].receive({ type: 'welcome', userId: 'u1' });
  h.sockets[0].receive({ type: 'state', hostId: 'u1', users: [{ id: 'u1', name: 'A', hasVoted: false }], votes: null });
  h.sockets[0].receive({ type: 'error', message: 'Only the host can reveal votes' });
  assert.deepStrictEqual(h.log.welcomed, ['u1']);
  assert.strictEqual(h.log.states.length, 1);
  assert.deepStrictEqual(h.log.errors, ['Only the host can reveal votes']);
  h.advance(60000);
  assert.strictEqual(h.sockets.length, 1, 'no timeout or retry after a successful welcome');
  assert.strictEqual(h.sockets[0].closed, false);
});

test('connection: never welcomed makes 1 attempt + 5 retries 3s apart, then gives up as invalid', () => {
  const h = harness();
  h.conn.start();
  h.sockets[0].drop();
  assert.strictEqual(h.sockets.length, 1);
  for (let retry = 1; retry <= 5; retry++) {
    h.advance(2999);
    assert.strictEqual(h.sockets.length, retry, 'not before 3s');
    h.advance(1);
    assert.strictEqual(h.sockets.length, retry + 1);
    h.sockets[retry].drop();
  }
  assert.strictEqual(h.sockets.length, 6);
  assert.deepStrictEqual(h.log.giveUp, ['invalid']);
  h.advance(10 * 60 * 1000);
  assert.strictEqual(h.sockets.length, 6, 'no further retries');
  assert.strictEqual(h.log.wakes, 6, 'wake ping before every attempt');
  assert.strictEqual(h.log.status[0], 'connecting');
  assert.ok(h.log.status.slice(1).every((s) => s === 'retrying'));
});

test('connection: an attempt that never welcomes times out after 10s and is retried', () => {
  const h = harness();
  h.conn.start();
  h.advance(9999);
  assert.strictEqual(h.sockets.length, 1);
  h.advance(1);
  assert.strictEqual(h.sockets[0].closed, true);
  h.advance(3000);
  assert.strictEqual(h.sockets.length, 2);
});

test('connection: a dropped working connection reconnects after 3s as a new participant, counter resets on welcome', () => {
  const h = harness();
  h.conn.start();
  h.sockets[0].receive({ type: 'welcome', userId: 'u1' });
  h.sockets[0].drop();
  assert.strictEqual(last(h.log.status), 'reconnecting');
  h.advance(3000);
  assert.strictEqual(h.sockets.length, 2);
  h.sockets[1].drop();
  h.advance(3000);
  h.sockets[2].receive({ type: 'welcome', userId: 'u9' });
  assert.deepStrictEqual(h.log.welcomed, ['u1', 'u9']);
  for (let i = 0; i < 5; i++) {
    last(h.sockets).drop();
    h.advance(3000);
  }
  last(h.sockets).drop();
  assert.deepStrictEqual(h.log.giveUp, ['unavailable'], 'full retry budget again after a welcome');
});

test('connection: server shutdown (1001) and heartbeat (1011) closes use the same 3s reconnect', () => {
  const h = harness();
  h.conn.start();
  h.sockets[0].receive({ type: 'welcome', userId: 'u1' });
  h.sockets[0].onclose({ code: 1001, reason: 'server_shutdown' });
  h.advance(3000);
  h.sockets[1].receive({ type: 'welcome', userId: 'u2' });
  h.sockets[1].onclose({ code: 1011 });
  h.advance(3000);
  assert.strictEqual(h.sockets.length, 3);
});

test('connection: stop() during the retry wait prevents reconnecting', () => {
  const h = harness();
  h.conn.start();
  h.sockets[0].receive({ type: 'welcome', userId: 'u1' });
  h.sockets[0].drop();
  h.conn.stop();
  h.advance(60000);
  assert.strictEqual(h.sockets.length, 1);
  assert.deepStrictEqual(h.log.giveUp, []);
});

test('connection: events from a stopped or replaced socket are ignored', () => {
  const h = harness();
  h.conn.start();
  const old = h.sockets[0];
  h.conn.stop();
  assert.strictEqual(old.closed, true);
  old.receive({ type: 'welcome', userId: 'ghost' });
  if (old.onclose) old.onclose({ code: 1006 });
  h.advance(60000);
  assert.deepStrictEqual(h.log.welcomed, []);
  assert.strictEqual(h.sockets.length, 1);

  h.conn.start();
  assert.strictEqual(h.sockets.length, 2);
  h.sockets[1].receive({ type: 'welcome', userId: 'u1' });
  h.conn.start();
  assert.strictEqual(h.sockets[1].closed, true);
  h.sockets[1].receive({ type: 'state', hostId: 'x', users: [] });
  assert.strictEqual(h.log.states.length, 0);
});

test('connection: a fresh start() after a working session reports never-welcomed failures as invalid', () => {
  const h = harness();
  h.conn.start();
  h.sockets[0].receive({ type: 'welcome', userId: 'u1' });
  h.conn.start();
  last(h.sockets).drop();
  for (let i = 0; i < 5; i++) {
    h.advance(3000);
    last(h.sockets).drop();
  }
  assert.deepStrictEqual(h.log.giveUp, ['invalid']);
});
