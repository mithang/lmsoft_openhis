import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { antibioticRowsFromData } from '../../src/lib/antibiotic-type';

/**
 * dot-2906 review161 slice1 X-36: audit fix dot-2900 (qxjbmc legacy
 * không dấu tương đương ngữ nghĩa, sai mã/text lạ fail-closed — giữ
 * nguyên, khóa dot2900) + nhãn Tổng level1/level2/tab-chọn.
 *
 * Planning → Review (senior tự approve, ghi doc data-counts-matrix
 * mục dot-2906 + report slice): SelectGridList gốc trả IList trần
 * nguyên danh sách (repo GetValidListByOrg, không phân trang; client
 * chỉ gửi typelevel/parentId, validator đọc cắt param lạ), BFF chuẩn
 * hóa mảng trần total=1/records=rows.length/page=1 (dot-2843). Nhưng
 * parser client chỉ kiểm isConsistentPagedCounts — payload paged
 * slice nhất quán (records > rows.length, page < total) vẫn qua,
 * nhãn Tổng = rows.length đếm thiếu và người dùng sửa/xóa trên danh
 * sách bị cắt trình bày như đầy đủ (fail-open, trái ý dot-2554).
 * Nay counts phải đúng nguyên danh sách: records === rows.length,
 * page === 1, total === (rỗng ? 0 : 1); lệch -> fail-closed.
 * Nhãn cấp 2 gắn tên nhóm lớn đã chọn (mẫu ward-bed-area-count
 * dot-2904) để sweep đọc testid phân biệt scope nhóm, không chỉ
 * heading. Tab thuốc/thư viện chung: kssType1 đổi xóa kssType2 +
 * options phụ thuộc hủy kết quả cũ (dot-1627/1737) — audit không
 * sửa file dùng chung trong slice này.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const level1 = [
  {
    Id: 'ac42f975-6897-411a-9505-eff6ec9cfa77',
    typeName: 'Nhom aminoglycosid',
    typelevel: '1',
    qxjb: '0',
    qxjbmc: 'Thuoc su dung khong han che',
    parentId: null,
  },
  {
    Id: '967f64f8-6fec-4b00-9d8e-4b38e579b864',
    typeName: 'Nhom Cephalosporin va Carbapenem',
    typelevel: '1',
    qxjb: '0',
    qxjbmc: 'Thuoc su dung khong han che',
    parentId: null,
  },
  {
    Id: 'b40968a1-1846-49e9-a77c-1a38bfed1bb7',
    typeName: 'Nhom Macrolide',
    typelevel: '1',
    qxjb: '0',
    qxjbmc: 'Thuoc su dung khong han che',
    parentId: null,
  },
];

describe('dot-2906 X-36 Antibiotic audit dot-2900 + nhãn Tổng', () => {
  it('nguyên danh sách thật level1 (legacy qxjbmc) vẫn qua, Tổng = 3 dòng', () => {
    const rows = antibioticRowsFromData(
      { rows: level1, total: 1, page: 1, records: 3 },
      '1',
    );
    expect(rows).toHaveLength(3);
    expect(
      antibioticRowsFromData({ rows: [], total: 0, page: 1, records: 0 }, '1'),
    ).toEqual([]);
  });

  it('paged slice bị cắt (records > rows) fail-closed, không Tổng thiếu', () => {
    for (const bad of [
      { rows: level1.slice(0, 2), total: 2, page: 1, records: 3 },
      { rows: level1.slice(0, 1), total: 1, page: 1, records: 3 },
      { rows: level1, total: 2, page: 1, records: 3 },
      { rows: level1, total: 1, page: 2, records: 3 },
      { rows: [], total: 1, page: 2, records: 3 },
      { rows: level1, total: 0, page: 1, records: 3 },
    ]) {
      expect(() => antibioticRowsFromData(bad, '1')).toThrow(
        'Dữ liệu loại kháng sinh không hợp lệ',
      );
    }
    // Cấp 2 cùng bất biến nguyên danh sách theo nhóm đã chọn.
    const detail = {
      Id: 'd1',
      typeName: 'Cephalosporin the he 3',
      typelevel: '2',
      qxjb: '1',
      qxjbmc: 'Thuoc su dung han che',
      parentId: level1[1].Id,
    };
    expect(
      antibioticRowsFromData(
        { rows: [detail], total: 1, page: 1, records: 1 },
        '2',
        level1[1].Id,
      ),
    ).toHaveLength(1);
    expect(() =>
      antibioticRowsFromData(
        { rows: [detail], total: 2, page: 1, records: 2 },
        '2',
        level1[1].Id,
      ),
    ).toThrow('Dữ liệu loại kháng sinh không hợp lệ');
  });

  it('nhãn Tổng level1/level2: testid riêng, cấp 2 gắn tên nhóm đã chọn', () => {
    const src = read(
      'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
    );
    expect(src).toContain('data-testid="antibiotic-group-count"');
    expect(src).toContain('data-testid="antibiotic-detail-count"');
    expect(src).toContain("unit: 'phân loại cấp 1'");
    expect(src).toContain("unit: 'phân loại cấp 2'");
    // dot-2906: nhãn cấp 2 tự chứa scope nhóm (mẫu dot-2904 WardBed).
    expect(src).toContain('— ${selectedGroup.typeName}');
    // Chưa chọn nhóm vẫn chưa xác định, không Tổng 0.
    expect(src).toContain(
      "'Chưa chọn nhóm lớn — chưa xác định tổng số phân loại cấp 2'",
    );
  });
});
