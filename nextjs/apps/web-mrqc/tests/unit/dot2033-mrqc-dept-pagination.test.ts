import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDepartmentOptions, deptOptionsNextOffset } from '@/lib/department-options';

/**
 * dot-2033 MRQC: dropdown khoa người dùng từng chỉ gom 100 user đầu
 * (đã có cảnh báo truncated + tải lại từ dot-1592/1952, không im
 * lặng) — nay phân trang gom tới total/trần 1000 như mẫu dot-2032
 * (EMR/OR/BaseWeb/BaseHosp/MRMS; CIS dot-1690/1964, Sett/PDS
 * dot-2029): dedupe mã đệm/hoa-thường, bỏ mã NaN/Infinity, lỗi giữa
 * chừng giữ options đã gom + cờ lỗi/nút thử lại riêng phần khoa,
 * vượt trần 1000 giữ cảnh báo truncated.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2033 web-mrqc dropdown khoa gom phân trang', () => {
  it('một option/khoa: mã đệm/hoa-thường dedupe, tên thật đến sau nâng tên', () => {
    expect(
      buildDepartmentOptions([
        { departmentCode: ' KS01 ', departmentName: '' },
        { departmentCode: 'ks01', departmentName: 'Khoa Nội' },
        { departmentCode: '  ', departmentName: 'Bỏ' },
        { departmentCode: 'NaN', departmentName: 'Bỏ' },
        { departmentCode: 'Infinity', departmentName: 'Bỏ' },
        { departmentCode: '-Infinity', departmentName: 'Bỏ' },
        { departmentCode: 'KS02', departmentName: null },
      ]),
    ).toEqual([
      { code: 'KS01', name: 'Khoa Nội' },
      { code: 'KS02', name: 'KS02' },
    ]);
  });

  it('offset bước theo cửa sổ, dừng ở total/trần 1000', () => {
    expect(deptOptionsNextOffset(0, 250, 100)).toBe(100);
    expect(deptOptionsNextOffset(100, 250, 100)).toBe(200);
    expect(deptOptionsNextOffset(200, 250, 50)).toBeNull();
    expect(deptOptionsNextOffset(800, 5000, 100)).toBe(900);
    expect(deptOptionsNextOffset(900, 5000, 100)).toBeNull();
    expect(deptOptionsNextOffset(0, 100, 100)).toBeNull();
    expect(deptOptionsNextOffset(0, Number.NaN, 100)).toBeNull();
  });

  it('UI gom phân trang + cờ lỗi/thử lại khoa, hết lấy 100 đầu', () => {
    const list = src('app/nguoi-dung/UsersClient.tsx');
    expect(list).toContain('`/api/nguoi-dung?offset=${offset}&limit=100&sort=Account&order=asc`');
    expect(list).toContain('offset = deptOptionsNextOffset(offset, total, body.data.length);');
    expect(list).toContain('data-testid="nguoi-dung-dept-retry"');
    expect(list).toContain('Chưa tải đủ danh sách khoa.');
    expect(list).toContain('setDeptTruncated(lastTotal !== null && lastTotal > 1000);');
    expect(list).toContain('Danh sách khoa để lọc chỉ lấy từ 1000 người dùng đầu tiên');
    // Lỗi giữa chừng giữ options đã gom (cả nhánh thành công lẫn lỗi).
    expect(list.split('setDeptOptions(buildDepartmentOptions(collected));').length - 1).toBe(2);
    expect(list).not.toContain("fetch('/api/nguoi-dung?offset=0&limit=100");
    expect(list).not.toContain('.catch(() => undefined)');
  });
});
