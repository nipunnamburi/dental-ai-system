import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFdiNumber } from './fdi-number.ts';

test('parseFdiNumber accepts valid permanent-tooth FDI numbers', () => {
  for (const value of ['11', '18', '21', '28', '31', '38', '41', '48']) {
    assert.equal(parseFdiNumber(value), value);
  }
});

test('parseFdiNumber rejects malformed and out-of-range numbers', () => {
  for (const value of ['', '1', '19', '49', '51', '46x']) {
    assert.throws(() => parseFdiNumber(value), /invalid FDI tooth number/i);
  }
});
