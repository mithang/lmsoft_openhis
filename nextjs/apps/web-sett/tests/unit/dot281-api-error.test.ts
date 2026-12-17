import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { friendlyErrorMessage } from '@his-next/i18n';

const APPS = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
// Hiển thị thẳng e.message làm lộ "Failed to fetch" tiếng Anh khi mất mạng.
// Ngoại lệ logic nội bộ kiểm tra token dùng String(e ?? '') — không khớp mẫu này.
const RAW = /\b(e|err|error) instanceof Error \? \1\.message : ('|")/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

describe('dot-281 lỗi API/phiên', () => {
  it('không còn hiển thị thẳng e.message ở 11 cổng', () => {
    const hits: string[] = [];
    for (const app of APPS) {
      for (const file of walk(join(process.cwd(), '..', app, 'src'))) {
        if (RAW.test(readFileSync(file, 'utf8'))) hits.push(file);
      }
    }
    expect(hits).toEqual([]);
  });
  it('helper dịch lỗi mạng/timeout, giữ lỗi nghiệp vụ', () => {
    expect(friendlyErrorMessage(new TypeError('Failed to fetch'), 'Dự phòng')).toContain('Không kết nối');
    expect(friendlyErrorMessage(new Error('Phiên đăng nhập không hợp lệ'), 'Dự phòng')).toBe(
      'Phiên đăng nhập không hợp lệ',
    );
  });
});
