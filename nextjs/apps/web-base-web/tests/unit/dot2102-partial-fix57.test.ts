import { describe, expect, it } from 'vitest';
import { compareJxCode } from '@/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink';
import { authTypeLabel, normalizeRegApp } from '@/lib/reg-apps';

// dot-2102 (partial-fix57, residual verify96): jxCode mã chuỗi
// (SysMedicineFormulationEntity.jxCode string) — Number() trần sắp
// '0x10' như 16/'1e2' như 100/'1.5' vào nhóm số; AuthType int?/enum
// — lẻ 1.5 hiện 'Không rõ (1.5)'.
describe('dot-2102 compareJxCode (base-web Formulation)', () => {
  it('nguyên thập phân trước theo giá trị, còn lại locale', () => {
    const codes = ['A1', '34', '2', '0x10', '1e2', '1.5', '+5', '007', 'B2'];
    expect([...codes].sort(compareJxCode)).toEqual([
      '2', '007', '34', '+5', '0x10', '1.5', '1e2', 'A1', 'B2',
    ]);
  });

  it('mã dài vượt safe-integer đúng thứ tự; bằng giá trị locale ổn định', () => {
    expect(compareJxCode('9007199254740992', '9007199254740993')).toBeLessThan(0);
    expect(compareJxCode('007', '7')).not.toBe(0);
    expect(compareJxCode('34', '34')).toBe(0);
  });
});

describe('dot-2102 reg-apps authType (base-web)', () => {
  it('int thật giữ, lẻ lùi alias/null, nhãn lẻ -> Không rõ', () => {
    expect(normalizeRegApp({ authType: 2 }).authType).toBe(2);
    expect(normalizeRegApp({ authType: 1.5, AuthType: 1 }).authType).toBe(1);
    expect(normalizeRegApp({ authType: 1.5 }).authType).toBeNull();
    expect(normalizeRegApp({ authType: '2' }).authType).toBeNull();
    expect(authTypeLabel(9)).toBe('Không rõ (9)');
    expect(authTypeLabel(1.5)).toBe('Không rõ');
    expect(authTypeLabel(Infinity)).toBe('Không rõ');
  });
});
