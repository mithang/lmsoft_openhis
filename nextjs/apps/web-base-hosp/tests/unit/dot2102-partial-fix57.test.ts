import { describe, expect, it } from 'vitest';
import type { MedicineRow } from '@/components/MedicineSearch';
import { jxCounts } from '@/lib/medicine-jx-filter';
import { authTypeLabel, normalizeRegApp } from '@/lib/reg-apps';

// dot-2102 (partial-fix57, residual verify96): jx là mã chuỗi
// (SysMedicineVO.jx string) — Number() trần sắp '0x10' như 16,
// '1e2' như 100; AuthType backend int?/enum 1-2 — lẻ 1.5 hiện
// 'Không rõ (1.5)' như mã thật.
const row = (jx: string): MedicineRow =>
  ({ ypId: 0, ypCode: 'x', ypmc: 'x', py: 'x', jx }) as MedicineRow;

describe('dot-2102 jxCounts sort (base-hosp)', () => {
  it('mã nguyên thập phân so số, hex/scientific/+5/5.0 không thành số', () => {
    // Nguyên thuần so giá trị (3 < 007=7 < 33); cặp lẫn phi-nguyên
    // giữ locale như cũ — '0x10' không còn chen như 16, '1e2' không
    // như 100 (cũ: ['2','10','0x10'] và ['50','1e2','200']).
    expect(jxCounts(['33', '3', '007'].map(row)).map((o) => o.jx)).toEqual(['3', '007', '33']);
    expect(jxCounts(['2', '0x10', '10'].map(row)).map((o) => o.jx)).toEqual(['0x10', '2', '10']);
    expect(jxCounts(['50', '1e2', '200'].map(row)).map((o) => o.jx)).toEqual(['1e2', '50', '200']);
    expect(jxCounts(['+5', '3', '5.0'].map(row)).map((o) => o.jx)).toEqual(['+5', '3', '5.0']);
  });

  it('mã dài vượt safe-integer vẫn đúng thứ tự (BigInt)', () => {
    const out = jxCounts(['9007199254740993', '9007199254740992'].map(row));
    expect(out.map((o) => o.jx)).toEqual(['9007199254740992', '9007199254740993']);
  });
});

describe('dot-2102 reg-apps authType (base-hosp)', () => {
  it('int thật giữ (1/2/9/-3), lẻ lùi alias/null, rác không qua', () => {
    expect(normalizeRegApp({ authType: 1 }).authType).toBe(1);
    expect(normalizeRegApp({ authType: 9 }).authType).toBe(9);
    expect(normalizeRegApp({ authType: -3 }).authType).toBe(-3);
    expect(normalizeRegApp({ authType: 1.5, AuthType: 2 }).authType).toBe(2);
    expect(normalizeRegApp({ authType: 1.5 }).authType).toBeNull();
    expect(normalizeRegApp({ authType: true, AuthType: [2] }).authType).toBeNull();
    expect(normalizeRegApp({ authType: Infinity }).authType).toBeNull();
  });

  it('nhãn: lẻ/Infinity/NaN runtime -> Không rõ, nguyên lạ giữ mã', () => {
    expect(authTypeLabel(1)).toBe('Web');
    expect(authTypeLabel(2)).toBe('WebApi');
    expect(authTypeLabel(9)).toBe('Không rõ (9)');
    expect(authTypeLabel(1.5)).toBe('Không rõ');
    expect(authTypeLabel(Infinity)).toBe('Không rõ');
    expect(authTypeLabel(Number.NaN)).toBe('Không rõ');
    expect(authTypeLabel(null)).toBe('Không rõ');
  });
});
