import { describe, expect, it } from 'vitest';
import { authTypeLabel, normalizeRegApp } from '@/lib/reg-apps';

// dot-2102 (partial-fix57): bản sao reg-apps thứ ba (web-sso) cùng
// residual verify96 — AuthType backend int?/enum Web=1, WebApi=2,
// lẻ 1.5 từng qua pickFiniteNumber hiện 'Không rõ (1.5)'.
describe('dot-2102 reg-apps authType (sso)', () => {
  it('int thật giữ (1/2/9), lẻ lùi alias/null, rác không qua', () => {
    expect(normalizeRegApp({ authType: 1 }).authType).toBe(1);
    expect(normalizeRegApp({ authType: 9 }).authType).toBe(9);
    expect(normalizeRegApp({ authType: 1.5, AuthType: 2 }).authType).toBe(2);
    expect(normalizeRegApp({ authType: 1.5 }).authType).toBeNull();
    expect(normalizeRegApp({ authType: true }).authType).toBeNull();
  });

  it('nhãn lẻ/Infinity/NaN -> Không rõ', () => {
    expect(authTypeLabel(2)).toBe('WebApi');
    expect(authTypeLabel(1.5)).toBe('Không rõ');
    expect(authTypeLabel(Infinity)).toBe('Không rõ');
    expect(authTypeLabel(Number.NaN)).toBe('Không rõ');
  });
});
