import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crudRowActionLabel } from '@/components/BaseCrudClient';

/**
 * Vòng 21 slice S4 web-base-web — a11y/form tiếp: lưới CRUD dùng
 * chung (BaseCrudClient, nền của hầu hết trang danh mục).
 * Quy trình sáu bước: (1) Planning: rà soát WCAG 2.2 AA + mẫu
 * HIS/EMR — vòng 18/19/20 đã phủ vùng cuộn bảng, phân trang
 * danh mục/người dùng, giữ tiêu điểm cơ sở/ứng dụng; khoảng trống
 * thật còn lại ở lưới dùng chung là nút Sửa/Xóa/thao tác dòng lặp
 * nguyên nhãn "Sửa"/"Xóa" không nêu bản ghi, nút thanh công cụ/
 * biểu mẫu/panel chọn không nêu danh mục, phân trang không nêu
 * trang đích, danh sách chọn liên hệ cuộn dọc không tới được bằng
 * bàn phím. Senior tự duyệt phạm vi chỉ nhãn trình bày/tiêu điểm,
 * không đổi nghiệp vụ, dữ liệu, route hay API; (2) Review kế hoạch:
 * chỉ BaseCrudClient + test này, không Shell.tsx/globals.css/
 * middleware/backend/docs vòng chung; (3) Development: helper
 * thuần crudRowActionLabel (mã — tên, bỏ GUID/trạng thái, lùi mã
 * bản ghi), aria-label ngữ cảnh cho thanh công cụ/trạng thái rỗng/
 * phân trang/panel chọn/biểu mẫu, vùng cuộn panel chọn là region
 * tabIndex 0 focus-visible ocean, hộp kiểm có focus-visible riêng
 * trong đích chạm nhãn 44px; (4) Testing: test khóa này +
 * round18-s2 + round19-s2 + round20-s4 + tsc phạm vi, không next
 * build/login/POST; (5) Review kết quả: đối chiếu Label in Name
 * (nhãn bắt đầu đúng chữ nhìn thấy), đích chạm 44px và tương phản
 * ocean ở lớp dùng chung; (6) Publishing: parent merge/push,
 * worker chỉ commit trên nhánh.
 */

const appRoot = join(__dirname, '..', '..');
const crud = readFileSync(join(appRoot, 'src/components/BaseCrudClient.tsx'), 'utf8');

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 21 S4: nhãn thao tác theo dòng nêu đúng bản ghi', () => {
  it('mã — tên của hai cột đầu, bắt đầu đúng chữ nhìn thấy', () => {
    expect(
      crudRowActionLabel('Sửa', 'Dạng bào chế', { jxCode: 'JX01', jxmc: 'Viên nén', zt: '1' }, ['jxCode', 'jxmc', 'zt'], 'jxCode'),
    ).toBe('Sửa Dạng bào chế: JX01 — Viên nén');
    expect(
      crudRowActionLabel('Xóa', 'Khoa', { dlId: 'K01', dlmc: 'Khoa Nội' }, ['dlId', 'dlmc'], 'dlId'),
    ).toBe('Xóa Khoa: K01 — Khoa Nội');
  });
  it('bỏ GUID và giá trị trạng thái, trim đệm, không lặp giá trị', () => {
    const guid = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
    expect(
      crudRowActionLabel('Sửa', 'Nhân viên', { Id: guid, zt: '1', Locked: 'false', code: ' NV01 ', name: 'NV01' }, ['Id', 'zt', 'Locked', 'code', 'name'], 'Id'),
    ).toBe('Sửa Nhân viên: NV01');
  });
  it('số hữu hạn làm mã được; object/mảng/bool không thành nhãn rác', () => {
    expect(
      crudRowActionLabel('Sửa', 'Thứ tự', { sort: 12, meta: { a: 1 }, tags: ['X'], flag: true }, ['sort', 'meta', 'tags', 'flag'], 'Id'),
    ).toBe('Sửa Thứ tự: 12');
  });
  it('không cột có nghĩa thì lùi mã bản ghi, thiếu nữa nói rõ chưa rõ mã', () => {
    expect(crudRowActionLabel('Xóa', 'Danh mục', { Id: 'A9', zt: '0' }, ['zt'], 'Id')).toBe(
      'Xóa Danh mục: A9',
    );
    expect(crudRowActionLabel('Xóa', 'Danh mục', { zt: '0' }, ['zt'], 'Id')).toBe(
      'Xóa Danh mục: bản ghi chưa rõ mã',
    );
  });
  it('ba nút dòng đều qua helper; lý do không được sửa nằm trong aria-label', () => {
    expect(crud).toContain(
      "aria-label={crudRowActionLabel('Sửa', config.title, row, columns.map((c) => c.key), idField) + (rowAllowEdit(config.fields, row) === false ? ' (không được sửa)' : '')}",
    );
    expect(crud).toContain(
      'aria-label={crudRowActionLabel(a.label, config.title, row, columns.map((c) => c.key), idField)}',
    );
    expect(crud).toContain(
      "aria-label={crudRowActionLabel('Xóa', config.title, row, columns.map((c) => c.key), idField)}",
    );
  });
});

describe('vòng 21 S4: thanh công cụ, phân trang, biểu mẫu có ngữ cảnh danh mục', () => {
  it('nút chung nêu danh mục, trạng thái rỗng dùng cùng nhãn', () => {
    for (const label of [
      'aria-label={`Tìm kiếm trong ${config.title}`}',
      'aria-label={`Xóa điều kiện lọc ${config.title}`}',
      'aria-label={`Thêm mới ${config.title}`}',
      'aria-label={`${a.label} — ${config.title}`}',
      'aria-label={`Tải lại danh sách ${config.title}`}',
      'aria-label={`Lưu ${config.title}`}',
      "aria-label={`Hủy ${editingId ? 'sửa' : 'thêm mới'} ${config.title}`}",
    ]) {
      expect(crud, label).toContain(label);
    }
    // Xóa lọc/Thêm mới/Tải lại xuất hiện ở cả thanh công cụ và trạng thái rỗng/hộp lỗi.
    expect((crud.match(/Xóa điều kiện lọc \$\{config\.title\}/g) ?? []).length).toBe(2);
    expect((crud.match(/Thêm mới \$\{config\.title\}/g) ?? []).length).toBe(2);
    expect((crud.match(/Tải lại danh sách \$\{config\.title\}/g) ?? []).length).toBe(2);
  });
  it('phân trang nêu trang đích, biểu mẫu là region có nhãn', () => {
    // Vòng 34 S3: nhãn biên riêng + ngữ cảnh danh mục, nhãn thường giữ trang đích.
    expect(crud).toContain('`Trang trước, tới trang ${page - 1} — ${config.title}`');
    expect(crud).toContain('đã ở trang đầu tiên, không có trang trước');
    expect(crud).toContain('`Trang sau, tới trang ${page + 1} — ${config.title}`');
    expect(crud).toContain('đã ở trang cuối cùng, không có trang sau');
    expect(crud).toContain(
      "role=\"region\" aria-label={`${editingId ? 'Sửa' : 'Thêm mới'} ${config.title}`}",
    );
    expect(crud).not.toMatch(/tabIndex=\{[1-9]/);
  });
});

describe('vòng 21 S4: panel chọn liên hệ tới được bằng bàn phím', () => {
  it('vùng cuộn là region có nhãn, tabIndex 0, focus-visible ocean', () => {
    expect(crud).toContain(
      'role="region" aria-label={`Danh sách chọn ${checkPanel.action.checkSelector.label.toLowerCase()}, cuộn để xem thêm mục`} tabIndex={0}',
    );
    expect(crud).toContain(
      'overflow-y-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]',
    );
  });
  it('từng ô chọn và nút Lưu/Hủy nêu loại liên hệ cùng bản ghi', () => {
    expect(crud).toContain(
      'aria-label={`${o.label} (${checkSelectorLabel}${checkPanel.title ? ` — ${checkPanel.title}` : \'\'})`}',
    );
    expect(crud).toContain('aria-label={`Lưu liên hệ ${checkSelectorLabel.toLowerCase()}');
    expect(crud).toContain('aria-label={`Hủy chọn liên hệ ${checkSelectorLabel.toLowerCase()}');
  });
});

describe('vòng 21 S4: đích chạm 44px, focus-visible ocean, tương phản AA', () => {
  it('lớp dùng chung của nút/ô nhập đạt 44px và focus-visible ocean/đỏ lỗi', () => {
    // Mọi nút đi qua btnCls/btnGhostCls/btnDangerCls (hoặc alias biểu mẫu).
    const buttons = (crud.match(/<button/g) ?? []).length;
    const buttonClasses = (crud.match(/className=\{(btnCls|btnGhostCls|btnDangerCls|formBtnCls|formBtnGhostCls)\}/g) ?? []).length;
    expect(buttonClasses).toBeGreaterThanOrEqual(buttons);
    for (const token of [
      'min-h-[44px] min-w-[44px]',
      'focus-visible:outline-[var(--his-ocean-primary)]',
      'focus-visible:outline-red-700',
      'placeholder:text-[var(--his-ocean-text-muted)]',
    ]) {
      expect(crud, token).toContain(token);
    }
    // Hộp kiểm nằm trong nhãn đích chạm 44px và có focus-visible riêng.
    expect((crud.match(/min-h-\[44px\][^"]*focus-within:outline-\[var\(--his-ocean-primary\)\]/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect((crud.match(/accent-\[var\(--his-ocean-primary\)\] focus-visible:outline-2/g) ?? []).length).toBe(2);
  });
  it('chữ ocean/đỏ trên nền tương ứng đạt AA 4,5:1, chỉ báo focus/viền đạt 3:1', () => {
    expect(contrast('#ffffff', '#0a5c8c')).toBeGreaterThanOrEqual(4.5); // nút chính, đầu gradient
    expect(contrast('#ffffff', '#0a4d73')).toBeGreaterThanOrEqual(4.5); // nút chính, cuối gradient
    expect(contrast('#0a4d73', '#ffffff')).toBeGreaterThanOrEqual(4.5); // nút phụ
    expect(contrast('#0a4d73', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // nút phụ khi hover
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(4.5); // nút Xóa, chữ lỗi trường
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5); // hộp lỗi
    expect(contrast('#476274', '#ffffff')).toBeGreaterThanOrEqual(4.5); // chữ phụ/placeholder
    expect(contrast('#476274', '#f4f9fc')).toBeGreaterThanOrEqual(4.5); // chữ phụ trên nền ocean
    expect(contrast('#dc2626', '#ffffff')).toBeGreaterThanOrEqual(4.5); // dấu sao bắt buộc
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3); // outline focus-visible
    expect(contrast('#1283c3', '#ffffff')).toBeGreaterThanOrEqual(3); // ring accent
    expect(contrast('#5f8dab', '#ffffff')).toBeGreaterThanOrEqual(3); // viền ô nhập/nút phụ
  });
});
