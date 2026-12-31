import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crudRowActionLabel, normalizeRows } from '@/components/BaseCrudClient';

/**
 * Vòng 100 slice S3 web-base-web — nút Sửa/Xóa/thao tác dòng
 * của lưới CRUD dùng chung (BaseCrudClient) trùng tên truy cập
 * ở dòng không có định danh nào.
 *
 * Planning: normalizeRows chỉ chặn dòng không phải object,
 * không chặn thiếu/trùng định danh, nên nhiều dòng {} hoặc
 * chỉ có cột trạng thái ('0'/'1') cùng tồn tại hợp lệ.
 * crudRowActionLabel (vòng 21) bỏ cột trạng thái/GUID, lùi mã
 * bản ghi rồi 'bản ghi chưa rõ mã' — các dòng đó có nút
 * Sửa/Xóa/thao tác cùng tên truy cập hệt nhau và ô hiện toàn
 * dấu gạch, trình đọc màn hình không phân biệt được đang thao
 * tác dòng nào (Sửa/thao tác dòng ghi thật; Xóa bị chặn thiếu
 * mã nhưng nhãn vẫn hứa cùng một bản ghi).
 * Review: không bịa mã/tên bản ghi — phân biệt bằng vị trí
 * dòng trên trang đang xem như vòng 94–99. Dòng có cột có
 * nghĩa hoặc có mã giữ nguyên nhãn cũ (vị trí bị bỏ qua);
 * trùng định danh thật là residual ghi nhận. Chỉ sửa
 * BaseCrudClient, giữ đích chạm 44px, mẫu 3 và nghiệp vụ.
 * Guard vòng 21 ghim nguyên văn ba biểu thức aria-label cũ
 * (chính chỗ thiếu vị trí gây khuyết) — ngoài phạm vi slice
 * này, parent cập nhật guard khi gộp như tiền lệ vòng 95/99.
 * Development: test đỏ trước.
 * Testing: targeted vòng 100 + hồi quy a11y liên quan + tsc.
 * Guard quét tĩnh/hàm thuần, không thay kiểm chứng trình đọc
 * màn hình thật (BLOCKED trong VM: không có NVDA/VoiceOver/
 * Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');

describe('vòng 100 S3 — dòng CRUD chưa rõ mã phân biệt bằng vị trí dòng', () => {
  it('normalizeRows cho nhiều dòng không định danh cùng tồn tại (nền của khuyết)', () => {
    expect(normalizeRows([{}, { zt: '0' }])).toEqual({
      rows: [{}, { zt: '0' }],
      total: 2,
    });
  });

  it('nhãn dòng chưa rõ mã kèm vị trí dòng trên trang, hai dòng khác nhau', () => {
    const first = crudRowActionLabel(
      'Xóa',
      'Danh mục',
      { zt: '0' },
      ['zt'],
      'Id',
      'dòng 1 trên trang 1 của bảng',
    );
    const second = crudRowActionLabel(
      'Xóa',
      'Danh mục',
      {},
      ['zt'],
      'Id',
      'dòng 2 trên trang 1 của bảng',
    );
    expect(first).toBe(
      'Xóa Danh mục: bản ghi chưa rõ mã — dòng 1 trên trang 1 của bảng',
    );
    expect(second).toBe(
      'Xóa Danh mục: bản ghi chưa rõ mã — dòng 2 trên trang 1 của bảng',
    );
    expect(first).not.toBe(second);
  });

  it('dòng có định danh giữ nguyên nhãn cũ, vị trí không lọt vào', () => {
    expect(
      crudRowActionLabel(
        'Sửa',
        'Khoa',
        { dlId: 'K01', dlmc: 'Khoa Nội' },
        ['dlId', 'dlmc'],
        'dlId',
        'dòng 3 trên trang 2 của bảng',
      ),
    ).toBe('Sửa Khoa: K01 — Khoa Nội');
    expect(
      crudRowActionLabel(
        'Xóa',
        'Danh mục',
        { Id: 'A9', zt: '0' },
        ['zt'],
        'Id',
        'dòng 3 trên trang 2 của bảng',
      ),
    ).toBe('Xóa Danh mục: A9');
  });

  it('không truyền vị trí thì giữ nguyên nhãn chưa rõ mã cũ (tương thích ngược)', () => {
    expect(crudRowActionLabel('Xóa', 'Danh mục', { zt: '0' }, ['zt'], 'Id')).toBe(
      'Xóa Danh mục: bản ghi chưa rõ mã',
    );
  });

  it('ba nút dòng đều truyền vị trí dòng/trang hiện tại vào helper', () => {
    expect(crud).toContain(
      "crudRowActionLabel('Sửa', config.title, row, columns.map((c) => c.key), idField, `dòng ${i + 1} trên trang ${page} của bảng`)",
    );
    expect(crud).toContain(
      'crudRowActionLabel(a.label, config.title, row, columns.map((c) => c.key), idField, `dòng ${i + 1} trên trang ${page} của bảng`)',
    );
    expect(crud).toContain(
      "crudRowActionLabel('Xóa', config.title, row, columns.map((c) => c.key), idField, `dòng ${i + 1} trên trang ${page} của bảng`)",
    );
  });

  it('giữ nguyên đích chạm 44px của nút dòng', () => {
    expect(crud).toContain(
      "const btnGhostCls =\n  'inline-flex min-h-[44px] min-w-[44px]",
    );
    expect(crud).toContain(
      "const btnDangerCls =\n  'inline-flex min-h-[44px] min-w-[44px]",
    );
  });
});
