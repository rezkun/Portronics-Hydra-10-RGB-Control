/**
 * Protocol regression tests.
 *
 * These tests protect the verified hardware contract: device IDs, report
 * sizes, and the 68-key LED map. They do not send any USB traffic.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  PROTOCOL,
  KEY_LAYOUT,
  KEY_LED_INDICES,
  UNMAPPED_LED_INDICES,
  LAYOUT_TOTAL_W,
  LAYOUT_ROWS,
} = require('../src/shared/protocol');

test('targets the verified wired Hydra 10 device', () => {
  assert.equal(PROTOCOL.vendorId, 0x258a);
  assert.equal(PROTOCOL.wiredProductId, 0x010c);
  assert.equal(PROTOCOL.keyCount, 68);
});

test('report geometry matches the verified 519-byte feature report', () => {
  assert.equal(PROTOCOL.reportId, 6);
  assert.equal(PROTOCOL.ledCount, 96);
  assert.equal(PROTOCOL.rgbBytes, PROTOCOL.ledCount * 3);
  assert.equal(PROTOCOL.reportSize, PROTOCOL.header.length + PROTOCOL.rgbBytes + PROTOCOL.padBytes);
  assert.equal(PROTOCOL.reportSize, 519);
  assert.deepEqual(PROTOCOL.headerWithId, [PROTOCOL.reportId, ...PROTOCOL.header]);
});

test('contains exactly 68 physical keys with unique ids', () => {
  assert.equal(KEY_LAYOUT.length, 68);
  assert.equal(new Set(KEY_LAYOUT.map((key) => key.id)).size, 68);
  assert.deepEqual(
    Array.from({ length: LAYOUT_ROWS }, (_, row) => KEY_LAYOUT.filter((key) => key.row === row).length),
    [15, 15, 14, 14, 10],
  );
});

test('every key has one unique, in-range LED index', () => {
  assert.equal(KEY_LED_INDICES.length, 68);
  assert.equal(new Set(KEY_LED_INDICES).size, 68);
  assert.equal(UNMAPPED_LED_INDICES.length, 28);
  for (const index of KEY_LED_INDICES) {
    assert.ok(Number.isInteger(index), `LED index must be an integer: ${index}`);
    assert.ok(index >= 0 && index < PROTOCOL.ledCount, `LED index out of range: ${index}`);
  }
});

test('on-screen geometry stays inside the 17.5u keyboard frame', () => {
  for (const key of KEY_LAYOUT) {
    assert.ok(key.w > 0, `${key.id}: width must be positive`);
    assert.ok(key.x >= 0, `${key.id}: x must be non-negative`);
    assert.ok(key.x + key.w <= LAYOUT_TOTAL_W + 0.001, `${key.id}: exceeds keyboard width`);
    assert.ok(key.colFrac >= 0 && key.colFrac <= 1, `${key.id}: colFrac must be 0..1`);
  }
});
