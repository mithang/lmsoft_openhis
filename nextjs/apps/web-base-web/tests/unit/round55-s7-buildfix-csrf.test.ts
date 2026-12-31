import { describe, expect, it } from 'vitest';
import { checkSameOrigin, checkSsoAdoptGet } from '@/lib/csrf';

/**
 * Vòng 55 S7 web-base-web, nền V2.2 44bcaa9dc — sửa build:
 * 3 lỗi lint no-useless-escape trong lib/csrf.ts (dòng 72, 79
 * của vòng 54 S5). Chỉ bỏ dấu gạch chéo ngược thừa trước `[`
 * trong lớp ký tự và trước `"` trong regex literal; tập ký tự
 * của hai regex không đổi nên hành vi host IPv6/CSRF phải giữ
 * nguyên. Test này khóa đúng các ký tự vừa chạm (`[`, `]`, `"`)
 * cùng host IPv6 hợp lệ/hỏng để chứng minh không nới cổng
 * fail-closed khi sửa lint.
 *
 * Quy trình: Planning (rà lỗi lint + hai regex) → Review (chỉ
 * bỏ escape thừa, không đổi tập ký tự) → Development (sửa 2
 * dòng + test khóa) → Testing (eslint file này + csrf.ts,
 * targeted test, hồi quy CSRF) → Review (đọc lại diff) →
 * Publishing (chỉ commit branch slice, không merge/push).
 */

function headersOf(map: Record<string, string>): Headers {
  return new Headers(map);
}

describe('vòng 55 S7 — sửa lint csrf.ts giữ nguyên hành vi host IPv6', () => {
  it('host IPv6 đúng dạng qua ghi cùng cổng, kể cả không cổng và cổng biên', () => {
    for (const [host, origin] of [
      ['[::1]:3538', 'http://[::1]:3538'],
      ['[::1]', 'http://[::1]'],
      ['[2001:db8::1]:65535', 'http://[2001:db8::1]:65535'],
      ['[fe80::1]:1', 'http://[fe80::1]:1'],
    ] as const) {
      expect(checkSameOrigin(headersOf({ host, origin })).ok, host).toBe(true);
    }
    expect(
      checkSsoAdoptGet(
        headersOf({ host: '[::1]:3538', origin: 'http://[::1]:5208' }),
      ).ok,
    ).toBe(true);
  });

  it('host IPv6 lồng ngoặc/rỗng/thừa ký tự/cổng hỏng vẫn bị chặn fail-closed', () => {
    for (const host of [
      '[[::1]]:3538',
      '[::1]]:3538',
      '[[::1]:3538',
      '[]:3538',
      '[::1]xyz',
      '[::1]:abc',
      '[::1]:',
      '[::1]:0',
      '[::1]:65536',
    ]) {
      expect(
        checkSameOrigin(headersOf({ host, origin: 'http://[::1]:3538' })).ok,
        host,
      ).toBe(false);
      expect(
        checkSsoAdoptGet(headersOf({ host, origin: 'http://[::1]:5208' })).ok,
        host,
      ).toBe(false);
    }
  });

  it('host thường chứa [ ] hoặc dấu nháy kép vẫn bị chặn như trước sửa lint', () => {
    for (const host of [
      'a[b:3538',
      'a]b:3538',
      'a"b:3538',
      '127.0.0.1":3538',
      'benh-vien#1:3538',
    ]) {
      expect(
        checkSameOrigin(
          headersOf({ host, origin: 'http://127.0.0.1:3538' }),
        ).ok,
        host,
      ).toBe(false);
    }
  });

  it('host thường hợp lệ và lệch cổng giữ nguyên verdict CSRF', () => {
    expect(
      checkSameOrigin(
        headersOf({ host: '127.0.0.1:3538', origin: 'http://127.0.0.1:3538' }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        headersOf({
          host: 'benh-vien.example:3538',
          origin: 'http://benh-vien.example:3538',
        }),
      ).ok,
    ).toBe(true);
    expect(
      checkSameOrigin(
        headersOf({ host: '[::1]:3538', origin: 'http://[::1]:5208' }),
      ).ok,
    ).toBe(false);
  });
});
