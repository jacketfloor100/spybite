'use strict';

const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const WebSocket = require('ws');

const port = Number(process.argv[2]);
assert.ok(Number.isInteger(port) && port > 0 && port < 65536,
  'Pass the port of a disposable local test server.');
const origin = `http://127.0.0.1:${port}`;
const sockets = [];
const timeout = 5000;

function client(label) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/play`, {
    origin, handshakeTimeout: timeout,
  });
  sockets.push(socket);
  const signals = new EventEmitter();
  const queue = [];
  let failure;

  socket.on('message', raw => {
    try {
      queue.push(JSON.parse(raw.toString()));
      if (queue.length > 512) queue.shift();
    } catch (error) {
      failure = error;
    }
    signals.emit('change');
  });
  socket.on('error', error => {
    failure = error;
    signals.emit('change');
  });
  socket.on('close', (code, reason) => {
    failure ??= new Error(`${label} disconnected (${code} ${reason})`);
    signals.emit('change');
  });

  function wait(type, predicate = () => true, description = type) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        finish(reject, new Error(`${label} timed out waiting for ${description}`));
      }, timeout);
      function finish(callback, result) {
        clearTimeout(timer);
        signals.off('change', check);
        callback(result);
      }
      function check() {
        try {
          const index = queue.findIndex(message => message.type === type && predicate(message));
          if (index >= 0) {
            const [match] = queue.splice(index, 1);
            finish(resolve, match);
          } else if (failure) {
            finish(reject, failure);
          }
        } catch (error) {
          finish(reject, error);
        }
      }
      signals.on('change', check);
      check();
    });
  }

  return {
    ready: wait('hi'),
    wait,
    send(data) {
      assert.equal(socket.readyState, WebSocket.OPEN, `${label} socket is open`);
      socket.send(JSON.stringify(data));
    },
    close() { socket.close(); },
  };
}

const roster = message => message.players.map(player => player.name).sort();
const actor = (message, id) => message.players.find(player => player.id === id);
const shot = (message, id) => message.events.find(event => event.kind === 'shot' && event.by === id);
const coordinates = { type: 'shoot', x: .5, y: .48, w: 640, h: 360, touch: false };

async function expectError(session, command) {
  session.send(command);
  const { message } = await session.wait('error');
  assert.equal(typeof message, 'string');
  assert.ok(message.trim(), 'Server returned an error explanation');
}

async function test() {
  const host = client('host');
  const guest = client('guest');
  const solo = client('other room');
  const invalid = client('invalid requests');
  const [leader, teammate, lonePlayer, stranger] = await Promise.all([
    host.ready, guest.ready, solo.ready, invalid.ready,
  ]);
  for (const hello of [leader, teammate, lonePlayer, stranger]) {
    assert.ok(typeof hello.id === 'string' && hello.id.length > 0);
  }
  assert.equal(new Set([leader.id, teammate.id, lonePlayer.id, stranger.id]).size, 4);

  host.send({ type: 'create', name: 'player01' });
  const lobby = await host.wait('lobby');
  assert.equal(lobby.host, leader.id);
  assert.deepEqual(roster(lobby), ['player01']);
  assert.equal(actor(lobby, leader.id).name, 'player01');
  assert.ok(typeof lobby.code === 'string' && lobby.code.length > 0);
  assert.ok(typeof lobby.url === 'string' && lobby.url.length > 0);
  assert.equal(new URL(lobby.url).hash, '#join=' + lobby.code);
  assert.ok(Array.isArray(lobby.qr) && lobby.qr.length >= 21);
  assert.ok(lobby.qr.every(row => typeof row === 'string'
    && row.length === lobby.qr.length && /^[01]+$/.test(row)));

  solo.send({ type: 'create', name: 'player03' });
  const otherLobby = await solo.wait('lobby');
  assert.notEqual(otherLobby.code, lobby.code);
  assert.equal(otherLobby.host, lonePlayer.id);
  assert.deepEqual(roster(otherLobby), ['player03']);

  await expectError(invalid, { type: 'join', code: 'INVALID', name: 'player04' });
  await expectError(invalid, { type: 'join', code: lobby.code, name: 'player01' });
  await expectError(invalid, { type: 'join', code: lobby.code, name: 'sam' });

  guest.send({ type: 'join', name: 'player02', code: lobby.code });
  const joined = await Promise.all([host.wait('lobby'), guest.wait('lobby')]);
  for (const message of joined) {
    assert.equal(message.code, lobby.code);
    assert.equal(message.host, leader.id);
    assert.deepEqual(roster(message), ['player01', 'player02']);
    assert.equal(actor(message, teammate.id).name, 'player02');
  }

  await expectError(guest, { type: 'start' });
  host.send({ type: 'start' });
  const opening = await Promise.all([host, guest].map(peer => peer.wait(
    'state', message => message.r.command > 0, 'the opening countdown',
  )));
  for (const message of opening) {
    assert.deepEqual(roster(message), ['player01', 'player02']);
    assert.equal(message.over, false);
  }

  solo.send({ type: 'start' });
  const loneMatch = await solo.wait('state', message => message.r.command > 0, 'the solo countdown');
  assert.deepEqual(roster(loneMatch), ['player03']);

  host.send({ type: 'skip' });
  const [before] = await Promise.all([host, guest].map(peer => peer.wait(
    'state', message => message.r.command === 0, 'the active match',
  )));

  const firstAmmo = actor(before, leader.id).ammo;
  const secondAmmo = actor(before, teammate.id).ammo;
  host.send(coordinates);
  const first = await Promise.all([host, guest].map(peer => peer.wait(
    'state', message => Boolean(shot(message, leader.id)), 'host shot',
  )));
  assert.deepEqual(shot(first[0], leader.id), shot(first[1], leader.id));
  for (const state of first) {
    assert.equal(actor(state, leader.id).ammo, firstAmmo - 1);
    assert.equal(actor(state, teammate.id).ammo, secondAmmo);
  }

  guest.send(coordinates);
  const second = await Promise.all([host, guest].map(peer => peer.wait(
    'state', message => Boolean(shot(message, teammate.id)), 'guest shot',
  )));
  assert.deepEqual(shot(second[0], teammate.id), shot(second[1], teammate.id));
  for (const state of second) {
    assert.equal(actor(state, leader.id).ammo, firstAmmo - 1);
    assert.equal(actor(state, teammate.id).ammo, secondAmmo - 1);
  }

  guest.close();
  const remaining = await host.wait(
    'state', message => message.players.length === 1, 'teammate removal after disconnect',
  );
  assert.deepEqual(roster(remaining), ['player01']);
  assert.deepEqual(roster(await solo.wait('state')), ['player03']);

  const league = await fetch(`${origin}/league`, { signal: AbortSignal.timeout(timeout) });
  assert.equal(league.status, 200);
  const { rows } = await league.json();
  assert.ok(Array.isArray(rows) && rows.length > 0);
  assert.ok(rows.some(row => row.name === 'sam' && row.seed === true));
  for (const row of rows) {
    assert.equal(typeof row.name, 'string');
    assert.ok(Number.isSafeInteger(row.score) && row.score >= 0);
    assert.ok(Number.isSafeInteger(row.wave) && row.wave >= 1);
    assert.equal(typeof row.seed, 'boolean');
  }
  console.log('Passed lobby, room isolation, join errors, co-op shots, disconnect, solo start, and league API.');
}

test().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  for (const socket of sockets) socket.terminate();
});
