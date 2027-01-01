import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 27 S2 (UI) — khuyết điểm còn sót trong 4 component:
 * - ChamDiemClient: dòng đếm kết quả chứa mã loại mẫu/số nhập viện
 *   người dùng gõ (chuỗi liền dài) nhưng chưa break-words như các
 *   khối lỗi/thông báo đã sửa vòng trước → tràn ngang mobile.
 * - HangMucClient: gốc/khung bảng chưa min-w-0, các khối lỗi/thông
 *   báo/đếm chưa ngắt chuỗi liền (mã loại mẫu gõ tay, lỗi máy chủ),
 *   ô bảng hiện chuỗi thô (tên/ghi chú liền dài ép bảng cuộn rất xa)
 *   trong khi ChamDiemClient đã bọc break-anywhere từ vòng 9.
 * - DonXinClient: thông báo phê duyệt chứa danh sách số đơn nối
 *   bằng dấu phẩy không khoảng trắng (chuỗi liền kinh điển), khối
 *   lỗi/đếm chưa ngắt chuỗi, ô bảng chuỗi thô, chi tiết hạng mục
 *   (itemDetails) tên/mã/loại rỗng hiện trống " ()" thay vì "—"
 *   và chuỗi liền dài tràn khung cuộn dọc.
 * - HangMucTypes: tên/mã loại bệnh án trong thẻ li chưa min-w-0 +
 *   ngắt chuỗi liền → tên dài không khoảng trắng tràn mobile.
 * Giữ mẫu 3: trắng chủ đạo, một xanh #003087, không gradient.
 */
const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');
const donXin = read('src/components/DonXinClient.tsx');

const WRAP = 'break-words [overflow-wrap:anywhere]';
const CELL = `<span className="${WRAP}">`;

/** Dòng mã nguồn đầu tiên chứa needle (để khẳng định class cùng dòng). */
function lineWith(src: string, needle: string): string {
  const line = src.split('\n').find((l) => l.includes(needle));
  expect(line, `không tìm thấy dòng chứa: ${needle}`).toBeDefined();
  return line as string;
}

describe('mrqc r27 s2 ui: ngắt chuỗi liền dài, giá trị rỗng hiện rõ', () => {
  it('ChamDiemClient: dòng đếm kết quả ngắt được mã/số nhập viện liền dài', () => {
    expect(lineWith(chamDiem, 'ref={resultCountRef}')).toContain(WRAP);
  });

  it('HangMucClient: gốc co được, khối lỗi/thông báo/đếm ngắt chuỗi liền', () => {
    expect(hangMuc).toContain('<div className="mt-4 min-w-0 max-w-full">');
    expect(lineWith(hangMuc, 'id="mrqc-hang-muc-error"')).toContain(WRAP);
    expect(lineWith(hangMuc, 'ref={messageRef}')).toContain(WRAP);
    expect(lineWith(hangMuc, 'ref={resultCountRef}')).toContain(WRAP);
    // Hai khối lỗi kèm nút Thử lại + cảnh báo chưa tải lại.
    const wrapBlocks = hangMuc.split(WRAP).length - 1;
    expect(wrapBlocks).toBeGreaterThanOrEqual(11);
  });

  it('HangMucClient: 6 ô dữ liệu bảng bọc ngắt chuỗi như ChamDiemClient vòng 9', () => {
    expect(hangMuc.split(CELL).length - 1).toBeGreaterThanOrEqual(6);
    expect(hangMuc).not.toContain("render: (r: Row) => fmt(r.Code)");
    expect(hangMuc).not.toContain("render: (r: Row) => fmt(r.Remark)");
  });

  it('DonXinClient: gốc co được, thông báo số đơn nối phẩy ngắt được', () => {
    expect(donXin).toContain('<div className="mt-4 w-full min-w-0">');
    expect(lineWith(donXin, 'ref={messageRef}')).toContain(WRAP);
    expect(lineWith(donXin, 'ref={resultCountRef}')).toContain(WRAP);
    expect(lineWith(donXin, '>{error}</span>')).toContain(WRAP);
  });

  it('DonXinClient: ô dữ liệu bảng bọc ngắt chuỗi liền', () => {
    expect(donXin.split(CELL).length - 1).toBeGreaterThanOrEqual(12);
    expect(donXin).not.toContain("render: (r: Row) => fmt(r.PatName)");
    expect(donXin).not.toContain("render: (r: Row) => fmt(r.ApplyReason)");
  });

  it('DonXinClient: chi tiết hạng mục rỗng hiện —, chuỗi liền ngắt được', () => {
    expect(donXin).toContain("group.Type.trim() ? group.Type : '—'");
    expect(donXin).toContain("item.Name.trim() ? item.Name : '—'");
    expect(donXin).toContain("item.Code.trim() ? item.Code : '—'");
    expect(lineWith(donXin, 'key={`${group.Type}-${groupIndex}`}')).toContain(WRAP);
  });

  it('HangMucTypes: tên/mã loại co và ngắt được trong thẻ li', () => {
    expect(lineWith(hangMucTypes, 'data-testid="hang-muc-types"')).toContain('min-w-0 max-w-full');
    expect(lineWith(hangMucTypes, '{t.name.trim()')).toContain(`min-w-0 ${WRAP}`);
    expect(hangMucTypes).toContain(`<span className="min-w-0 ${WRAP} text-sm text-slate-600">`);
  });

  it('giữ mẫu 3 + đích chạm/chữ nhập: không gradient, ô nhập 44px text-base', () => {
    for (const src of [chamDiem, hangMuc, hangMucTypes, donXin]) {
      expect(src).not.toContain('gradient');
    }
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain("min-h-[44px] w-full min-w-0 max-w-full");
      expect(src).toContain('text-base focus-visible:outline-2');
    }
  });
});
