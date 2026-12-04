import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrast, mix, over, withAlpha, simulate, distance, toHex, parse } from '../../scripts/lib/color.js';

test('WCAG contrast matches known values', () => {
  assert.equal(contrast('#000000', '#FFFFFF').toFixed(2), '21.00');
  assert.equal(contrast('#777777', '#FFFFFF').toFixed(2), '4.48');
  assert.equal(contrast('#FFFFFF', '#FFFFFF'), 1);
});
test('alpha compositing and mixing', () => {
  assert.equal(over('#00000080', '#FFFFFF'), '#7F7F7F');
  assert.equal(mix('#000000', '#FFFFFF', 0.5), '#808080');
  assert.equal(withAlpha('#FF0000', 0.5), '#FF000080');
  assert.equal(toHex(parse('#abc')), '#AABBCC');
});
test('deuteranopia collapses pure red and green much closer together', () => {
  const normal = distance('#D7263D', '#2E9E4F');
  const cvd = distance(simulate('#D7263D', 'deuteranopia'), simulate('#2E9E4F', 'deuteranopia'));
  assert.ok(cvd < normal / 2, `${cvd} vs ${normal}`);
});
