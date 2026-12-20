import { describe, expect, it } from 'vitest';
import { adviceCellText } from '@/lib/doctor-advice';
import { cellText } from '@/lib/emr-record';

describe('dot-2056 partial-fix18 (web-emr)', () => {
  it('adviceCellText: bool Có/Không, rác —, scalar thật giữ', () => {
    expect(adviceCellText(true)).toBe('Có');
    expect(adviceCellText(false)).toBe('Không');
    expect(adviceCellText({})).toBe('—');
    expect(adviceCellText(['a', 'b'])).toBe('—');
    expect(adviceCellText(Number.POSITIVE_INFINITY)).toBe('—');
    expect(adviceCellText('  Dài hạn ')).toBe('Dài hạn');
    expect(adviceCellText(0)).toBe('0');
  });
  it('cellText nhãn chỉ khớp mã scalar trim', () => {
    expect(cellText(['1'], 'ghzt')).not.toContain('Đã thu phí');
    expect(cellText(' 1 ', 'ghzt')).toBe('1 — Đã thu phí');
    expect(cellText('   ', 'ghzt')).toBe('—');
    expect(cellText(Number.POSITIVE_INFINITY, 'ghzt')).toBe('—');
    expect(cellText(1, 'ghzt')).toBe('1 — Đã thu phí');
    expect(cellText(true, 'ghzt')).toBe('Có');
  });
});
