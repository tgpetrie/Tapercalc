import assert from 'node:assert/strict';
import test from 'node:test';
import { formatClockTime, localClockTime } from './journalDisplay.js';

test('clock preferences format the same wall time, including noon and midnight', () => {
  assert.equal(formatClockTime('14:30'), '2:30 PM');
  assert.equal(formatClockTime('14:30', '24h'), '14:30');
  assert.equal(formatClockTime('00:00', '12h'), '12:00 AM');
  assert.equal(formatClockTime('12:05', '12h'), '12:05 PM');
  assert.equal(formatClockTime('06:07:08', '12h'), '6:07:08 AM');
  assert.equal(formatClockTime('', '24h'), '');
  assert.equal(formatClockTime('legacy time', '12h'), 'legacy time');
  assert.equal(localClockTime(new Date(2026, 11, 4, 7, 5)), '07:05');
});
