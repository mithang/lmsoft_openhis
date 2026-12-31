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
 * trong, ký tự biên U+007E/U+0080 giữ nguyên.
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

  it('khóa hợp lệ và ký tự biên giữ nguyên', () => {
    expect(
      stripEnvelopeKeys({
        'khóa map': 1,
        [`a${String.fromCharCode(0x7e)}b`]: 2,
        [`a${String.fromCharCode(0x80)}b`]: 3,
        keep: 0,
      }),
    ).toEqual({
      'khóa map': 1,
      [`a${String.fromCharCode(0x7e)}b`]: 2,
      [`a${String.fromCharCode(0x80)}b`]: 3,
      keep: 0,
    });
  });
});
