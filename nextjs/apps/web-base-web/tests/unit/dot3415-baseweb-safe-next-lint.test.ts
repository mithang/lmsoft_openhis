import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveSafeNextPath } from '@/lib/safe-next';

/**
 * dot-3415 vòng 11 web-base-web, nền V2.2 2f127f4a2 — sửa lỗi
 * lint `no-control-regex` ở safe-next.ts:22 khiến rebuild dừng
 * sau khi biên dịch xong. Kiểm tra ký tự điều khiển được viết
 * lại theo mã ký tự; các ca dưới khóa đúng tập cũ U+0000..U+0020
 * và U+007F, đồng thời khóa luật chống open-redirect còn nguyên.
 */
describe('dot3415 đích next an toàn — tập ký tự bị chặn giữ nguyên', () => {
  it('mọi mã U+0000..U+0020 ở bất kỳ vị trí nào đều về /', () => {
    for (let code = 0x00; code <= 0x20; code += 1) {
      const ch = String.fromCharCode(code);
      expect(resolveSafeNextPath(`/${ch}co-so`), `mã ${code}`).toBe('/');
      expect(resolveSafeNextPath(`/co-so${ch}`), `mã ${code}`).toBe('/');
    }
  });

  it('U+007F (DEL) bị chặn, CRLF đã giải mã bị chặn', () => {
    expect(resolveSafeNextPath('/co-so\u007f')).toBe('/');
    expect(resolveSafeNextPath('/\r\nSet-Cookie: x=1')).toBe('/');
    expect(resolveSafeNextPath('/co-so\t')).toBe('/');
  });

  it('mã ngay ngoài tập bị chặn vẫn qua: U+0021, U+007E, tiếng Việt có dấu', () => {
    expect(resolveSafeNextPath('/co-so!')).toBe('/co-so!');
    expect(resolveSafeNextPath('/co-so~')).toBe('/co-so~');
    expect(resolveSafeNextPath('/cơ-sở?kw=đơn-vị')).toBe('/cơ-sở?kw=đơn-vị');
  });

  it('luật chống open-redirect còn nguyên sau khi viết lại', () => {
    expect(resolveSafeNextPath('https://evil.example/')).toBe('/');
    expect(resolveSafeNextPath('//evil.example/')).toBe('/');
    expect(resolveSafeNextPath('/\\evil.example')).toBe('/');
    expect(resolveSafeNextPath('/login?next=/co-so')).toBe('/');
    expect(resolveSafeNextPath('/api/auth/logout')).toBe('/');
    expect(resolveSafeNextPath('/co-so')).toBe('/co-so');
    expect(resolveSafeNextPath(null)).toBe('/');
    expect(resolveSafeNextPath(undefined)).toBe('/');
  });

  it('nguồn không còn biểu thức chính quy chứa ký tự điều khiển, không tắt luật lint', () => {
    const source = readFileSync(join(process.cwd(), 'src/lib/safe-next.ts'), 'utf8');
    expect(source).not.toContain('\\u0000');
    expect(source).not.toContain('\\u007f');
    expect(source).not.toContain('eslint-disable');
    expect(source).toContain('charCodeAt');
  });
});
