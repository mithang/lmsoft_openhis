import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';

/**
 * Vòng 72 web-check web-base-web — sửa FAIL-BUILD lint trên
 * nền 7a4b2caeb: envelope-strip.ts dùng regex khoảng ký tự
 * điều khiển (U+0000–U+001F, U+007F) nên `next build` đỏ
 * no-control-regex ở bước lint. Nay quét mã ký tự trực tiếp
 * (hasControlChar) giữ đúng tập ký tự bị chặn, không thêm
 * eslint-disable. Khóa thường, khóa map có khoảng trắng
 * trong, ký tự biên U+007E giữ nguyên.
 *
 * Vòng 74 S4 cập nhật kỳ vọng U+0080 theo chính sách vòng
 * 73: dải điều khiển C1 U+0080..U+009F (kể cả U+0080/U+0085)
 * trong khóa ném TypeError như C0, không còn giữ nguyên như
 * kỳ vọng vòng 72 — test này đỏ trên nền f4aed0f63 đúng vì
 * kỳ vọng cũ đó.
 */

const appRoot = join(__dirname, '..', '..');
const source = readFileSync(
  join(appRoot, 'src/lib/envelope-strip.ts'),
  'utf8',
);

describe('vòng 72 web-check — bỏ regex ký tự điều khiển', () => {
  it('nguồn không còn eslint-disable hay regex khoảng điều khiển', () => {
    expect(source).not.toContain('eslint-disable');
    expect(source).not.toContain('\\u0000-\\u001f');
    expect(source).toContain('function hasControlChar(');
    expect(source).toContain('hasControlChar(k)');
  });

  it('khóa chứa ký tự điều khiển vẫn ném TypeError', () => {
    for (const code of [0x00, 0x09, 0x0a, 0x1f, 0x7f]) {
      const key = `a${String.fromCharCode(code)}b`;
      expect(
        () => stripEnvelopeKeys({ [key]: 1 }),
        `U+${code.toString(16)}`,
      ).toThrow(TypeError);
    }
    expect(() =>
      stripEnvelopeKeys({ nested: { [`x${String.fromCharCode(0x7f)}`]: 1 } }),
    ).toThrow(TypeError);
  });

  it('khóa hợp lệ và ký tự biên U+007E giữ nguyên, C1 U+0080..U+009F ném', () => {
    expect(
      stripEnvelopeKeys({
        'khóa map': 1,
        [`a${String.fromCharCode(0x7e)}b`]: 2,
        keep: 0,
        none: null,
        empty: [],
      }),
    ).toEqual({
      'khóa map': 1,
      [`a${String.fromCharCode(0x7e)}b`]: 2,
      keep: 0,
      none: null,
      empty: [],
    });
    for (const code of [0x80, 0x85, 0x9f]) {
      expect(
        () =>
          stripEnvelopeKeys({ [`a${String.fromCharCode(code)}b`]: 3 }),
        `U+${code.toString(16)}`,
      ).toThrow(TypeError);
    }
  });
});
