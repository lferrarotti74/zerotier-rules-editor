// Every option the Visual Builder offers must produce rules the compiler accepts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { CHARACTERISTICS } from '../frontend/src/constants.js';
import {
  ETHERTYPE_OPTIONS,
  PROTOCOL_OPTIONS,
  TAG_CONDITIONS,
  characteristicKeyword,
  generateScript,
} from '../frontend/src/codegen.js';

const { compile } = createRequire(import.meta.url)('../backend/rule-compiler.js');

const assertCompiles = (script) =>
  assert.equal(compile(script, [], {}, {}), null, `does not compile:\n${script}`);

const accept = (type, value, extra = {}) =>
  generateScript({ rules: [{ action: 'accept', conditions: [{ type, value, ...extra }] }] });

test('default rules compile', () => {
  assertCompiles(readFileSync(new URL('../frontend/default-rules.txt', import.meta.url), 'utf8'));
});

test('dropdown values compile', () => {
  ETHERTYPE_OPTIONS.forEach(({ value }) => assertCompiles(accept('ethertype', value)));
  PROTOCOL_OPTIONS.forEach(({ value }) => assertCompiles(accept('ipprotocol', value)));
  Object.values(CHARACTERISTICS).forEach((name) => assertCompiles(accept('chr', characteristicKeyword(name))));
});

test('default values of the other conditions compile', () => {
  const values = {
    dport: '80', sport: '80',
    ztsrc: '0000000000', ztdest: '0000000000',
    ipsrc: '0.0.0.0/0', ipdest: '0.0.0.0/0',
    macsrc: '00:00:00:00:00:00', macdest: '00:00:00:00:00:00',
  };
  Object.entries(values).forEach(([type, value]) => assertCompiles(accept(type, value)));
  TAG_CONDITIONS.forEach((type) => assertCompiles(accept(type, '0', { id: '0', not: true })));
});

test('actions, macros and capabilities compile', () => {
  const rule = (action) => ({ action, conditions: [] });
  assertCompiles(generateScript({
    macros: [{ name: 'web', rules: [rule('accept')] }],
    capabilities: [{ name: 'c', id: '1', includes: [{ name: 'web' }, { name: '' }], rules: [rule('accept')] }],
    rules: ['tee', 'break', 'drop', 'accept'].map(rule),
  }));
});
