import test from 'node:test';
import assert from 'node:assert/strict';
import { displayPosition, galleryLength, dividerInset, wingInset } from './displayLayout.js';
import { horizontalLimit } from './sideAisles.js';
import { galleryCapacities } from '../zones.js';

test('numbered positions follow the main hall and side aisle plan', () => {
  assert.deepEqual(galleryCapacities, [8, 20, 20]);
  for (let gallery = 0; gallery < 3; gallery++) {
    const positions = Array.from({ length: galleryCapacities[gallery] }, (_, i) => displayPosition(i, gallery));
    assert.equal(new Set(positions.map(p => p.x + ',' + p.offset)).size, positions.length);
    assert.equal(positions.filter(p => p.kind === 'main').length, 8);
    assert.equal(positions.filter(p => p.kind === 'dividerBack').length, gallery ? 6 : 0);
    assert.equal(positions.filter(p => p.kind === 'outer').length, gallery ? 6 : 0);
    const length = galleryLength(gallery, positions.length);
    for (const p of positions) {
      assert.ok(p.offset > 0 && p.offset < length);
      if (gallery && p.kind !== 'outer') {
        assert.ok(p.offset > dividerInset && p.offset < length - dividerInset);
      }
    }
  }
});

test('side access is restricted to the expanded galleries', () => {
  const bounds = [
    { index: 0, startZ: 6, endZ: -20.5 },
    { index: 1, startZ: -20.5, endZ: -47 },
    { index: 2, startZ: -47, endZ: -73.5 }
  ];
  assert.equal(horizontalLimit(-5, bounds), 6.3);
  assert.equal(horizontalLimit(-30, bounds), 15);
  assert.equal(horizontalLimit(-60, bounds), 15);
  assert.equal(horizontalLimit(bounds[1].startZ - wingInset / 2, bounds), 6.3);
  assert.ok(galleryLength(1, 22) > galleryLength(1, 20));
  assert.ok(displayPosition(20, 1).offset < galleryLength(1, 21));
});
