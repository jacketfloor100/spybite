'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const seeds = Object.freeze([
  ['sam', 24000, 12],
  ['elon', 20180, 11],
  ['sundar', 17800, 10],
  ['crtghost', 13750, 8],
  ['bleepfox', 11100, 7],
  ['neonmoth', 8670, 6],
  ['tilewitch', 6210, 5],
  ['dustloop', 4540, 4],
  ['pixelwasp', 2930, 3],
  ['bitsnail', 1700, 2],
].map(([name, score, wave]) => Object.freeze({ name, score, wave, seed: true })));

const seedNames = new Set(seeds.map(row => row.name));

function validPlayer(name, score, wave) {
  return typeof name === 'string' && /^[a-z0-9_]{2,12}$/.test(name)
    && !seedNames.has(name) && Number.isSafeInteger(score) && score >= 0
    && Number.isSafeInteger(wave) && wave >= 1;
}

function compareScores(a, b) {
  return b.score - a.score || b.wave - a.wave || a.name.localeCompare(b.name, 'en');
}

function keepBest(players, name, score, wave) {
  const entry = { name, score, wave };
  const previous = players.get(name);
  if (previous && compareScores(entry, previous) >= 0) return false;
  players.set(name, entry);
  return true;
}

function readPlayers(filePath) {
  const players = new Map();
  let rows;
  try {
    rows = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return players;
    throw error;
  }
  if (!Array.isArray(rows)) return players;
  for (const row of rows) {
    if (row && row.seed !== true && validPlayer(row.name, row.score, row.wave)) {
      keepBest(players, row.name, row.score, row.wave);
    }
  }
  return players;
}

function writePlayers(filePath, players) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporary = filePath + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temporary, JSON.stringify([...players.values()]) + '\n', { flag: 'wx', mode: 0o600 });
    fs.renameSync(temporary, filePath);
  } catch (error) {
    if (error.code !== 'EEXIST') fs.rmSync(temporary, { force: true });
    throw error;
  }
}

function createLeague(filePath) {
  filePath = path.resolve(filePath);
  let players = readPlayers(filePath);
  return {
    record(name, score, wave) {
      if (!validPlayer(name, score, wave)) return false;
      const updated = new Map(players);
      if (!keepBest(updated, name, score, wave)) return false;
      writePlayers(filePath, updated);
      players = updated;
      return true;
    },
    list() {
      const recorded = [...players.values()].map(row => ({ ...row, seed: false }));
      return [...seeds, ...recorded].sort(compareScores).map(row => ({ ...row }));
    },
  };
}

module.exports = { createLeague, seeds };
