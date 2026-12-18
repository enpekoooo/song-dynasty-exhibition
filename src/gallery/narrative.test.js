import test from 'node:test';
import assert from 'node:assert/strict';
import { splitNarrative } from './narrative.js';

test('narratives retain all text in reading order across walls and column faces', () => {
  const text = '宋代食器。\n酒器與宴飲！茶事文化。'.repeat(100);
  for (const count of [3, 4]) {
    const parts = splitNarrative(text, count);
    assert.equal(parts.length, count);
    assert.equal(parts.join(''), text);
    assert.ok(parts.every(part => part.length > 0));
  }
});

test('short text and Unicode characters are preserved', () => {
  assert.deepEqual(splitNarrative('', 3), ['', '', '']);
  assert.equal(splitNarrative('茶🍵器', 4).join(''), '茶🍵器');
  assert.throws(() => splitNarrative('文字', 0), RangeError);
});
