import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fybzText } from '@/components/OutpatientPharmacyClient';
import { fybzLabel } from '@/lib/outpatient-pharmacy';

describe('dot-2056 partial-fix18 (web-pds)', () => {
  it('fybzLabel/fybzText: mảng không khớp giả, rác —, mã đệm/lạ giữ', () => {
    for (const fn of [fybzLabel, fybzText]) {
      expect(fn(['1'])).toBe('—');
      expect(fn({})).toBe('—');
      expect(fn(true)).toBe('—');
      expect(fn(Number.POSITIVE_INFINITY)).toBe('—');
      expect(fn('   ')).toBe('—');
      expect(fn(' 1 ')).toBe('Đã xếp');
      expect(fn(2)).toBe('Đã phát');
      expect(fn('9')).toBe('9');
    }
  });
  it('pick identity + ParityPanel displayValue scalar (needle)', () => {
    const client = readFileSync('src/components/OutpatientPharmacyClient.tsx', 'utf8');
    expect(client).toContain('dot-2056: pick là identity');
    expect(client).not.toContain("if (v !== null && v !== undefined && v !== '') return String(v);");
    const panel = readFileSync('src/components/ParityPanel.tsx', 'utf8');
    expect(panel).toContain('dot-2056: nhãn chỉ khớp mã scalar trim');
    expect(panel).not.toContain('const s = String(v);');
  });
});
