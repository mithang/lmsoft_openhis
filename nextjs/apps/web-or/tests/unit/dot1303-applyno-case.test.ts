import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1303 (theo scan W119): grid POST /api/OpRegister/GetPagintionListForRegistration
 * trả ArrangeRegVO với property `Applyno` (hoa A); OR.API serialize Newtonsoft
 * không ContractResolver/camelCase nên JSON key giữ nguyên `Applyno`.
 * Frontend đọc phân biệt hoa/thường, không fallback — khai `key:'applyno'`
 * làm cột "Số đơn" trống lặng lẽ ở 3 trang dưới đây.
 *
 * Ngược lại response ghi đơn OpApply/SubmitForm(1) là anonymous type
 * `{ message, applyno }` (thường) nên ActionForm trong OrParity phải giữ
 * `applyno` thường — không đổi thành `Applyno`.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const segment = (t: string, from: string, to?: string) => {
  const start = t.indexOf(from);
  expect(start, `không thấy mốc "${from}"`).toBeGreaterThanOrEqual(0);
  const end = to ? t.indexOf(to, start) : t.length;
  expect(end, `không thấy mốc "${to}"`).toBeGreaterThan(start);
  return t.slice(start, end);
};

describe('dot-1303 key Applyno của grid đăng ký', () => {
  it.each([
    ['src/app/bao-cao/Client.tsx', 'Đăng ký phẫu thuật', 'Lịch sắp xếp'],
    ['src/app/ca-mo/dang-ky-sau-mo/Client.tsx', 'Danh sách đăng ký', 'Chi tiết đăng ký theo lịch'],
    ['src/app/phi-mo/Client.tsx', 'Ca mổ đã đăng ký', undefined],
  ] as const)('%s dùng key Applyno (hoa) cho cột Số đơn', (file, from, to) => {
    const grid = segment(read(file), from, to);
    expect(grid).toContain('endpoint="/api/OpRegister/GetPagintionListForRegistration"');
    expect(grid).toContain("{key:'Applyno',label:'Số đơn'}");
    expect(grid).not.toContain("key:'applyno'");
  });

  it('ActionForm giữ applyno thường của response ghi đơn', () => {
    const t = read('src/components/OrParity.tsx');
    expect(t).toContain('applyno?: string');
    expect(t).toContain('data?.applyno');
    expect(t).not.toContain('Applyno?: string');
    expect(t).not.toContain('data?.Applyno');
  });
});
