import { describe, expect, it } from 'vitest';
import { formatDateTime } from '@/lib/format';

describe('formatDateTime', () => {
  it('renders an ISO timestamp in the fixed en-GB layout', () => {
    expect(formatDateTime('2026-01-15T10:30:00.000Z')).toBe('15 Jan 2026, 10:30');
  });

  it('pads single-digit days and hours', () => {
    expect(formatDateTime('2026-03-05T04:07:00.000Z')).toBe('05 Mar 2026, 04:07');
  });

  it('uses a 24-hour clock', () => {
    expect(formatDateTime('2026-03-05T23:45:00.000Z')).toBe('05 Mar 2026, 23:45');
  });

  it.each(['', 'not a date', '2026-13-45T99:99:99Z'])('falls back to a dash for %o', (value) => {
    expect(formatDateTime(value)).toBe('—');
  });
});
