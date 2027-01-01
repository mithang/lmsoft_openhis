import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 31 — S2 UI: khe tràn mobile/đích chạm còn sót ở ba
 * client chấm điểm/hạng mục/đơn xin sau các vòng trước. Nút Thử lại
 * (cả ba client) mới có min-height 44px, chưa có min-width 44px/
 * max-w-full nên đích chạm ngang không được bảo đảm và nút có thể
 * vượt bề ngang khối lỗi hẹp; DonXinClient nút lọc trạng thái nhãn
 * enum dài chưa co/bẻ dòng, summary danh mục + vùng cuộn itemDetails
 * + wrapper bảng 13 cột + gợi ý phê duyệt chưa giới hạn bề ngang;
 * HangMucClient lưới form thêm/sửa thiếu min-w-0 như ChamDiemClient,
 * tiêu đề sửa chứa mã hạng mục chuỗi liền chưa bẻ dòng, ô Điểm trừ/
 * Thứ tự type=number thiếu inputMode nên bàn phím mobile không mở
 * đúng bàn phím số. Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh
 * #003087, không gradient/nhiều màu, chữ nhập 16px, tiếng Việt có dấu.
 * DonXinClient không dùng max-w-* (guard full-screen vòng 3 S2)
 * nên chỉ min-w-0/bẻ dòng/đích chạm, không max-w-full.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const count = (src: string, needle: string) => src.split(needle).length - 1;
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r31 S2 — nút Thử lại đủ đích chạm 44x44, không vượt khối lỗi', () => {
  it('ChamDiemClient/HangMucClient: hai nút Thử lại đỏ có min-w-44 + max-w-full', () => {
    for (const src of [chamDiem, hangMuc]) {
      expect(
        count(src, `min-h-[44px] rounded-md border border-red-300 px-3 font-semibold ${FOCUS} min-w-[44px] max-w-full`),
      ).toBe(2);
    }
  });

  it('DonXinClient: nút Thử lại đỏ + nút Thử lại itemDetails cùng chuẩn', () => {
    expect(donXin).toContain(
      `min-h-[44px] rounded-md border border-red-300 px-3 font-semibold ${FOCUS} min-w-[44px]`,
    );
    expect(donXin).toContain(
      `min-h-[44px] rounded-md border border-slate-300 px-3 font-semibold text-[#003087] ${FOCUS} min-w-[44px]`,
    );
  });

  it('khối bọc nút Tải/Lưu của ChamDiemClient co theo bề ngang', () => {
    expect(chamDiem).toContain('<div className="min-w-0 max-w-full">');
    expect(chamDiem).toContain('<div className="mt-4 min-w-0 max-w-full">');
    expect(chamDiem).not.toContain('<div className="mt-4">');
  });
});

describe('MRQC r31 S2 — DonXinClient hết tràn mobile', () => {
  it('hàng lọc + nút lọc trạng thái nhãn enum dài co và bẻ chuỗi liền', () => {
    expect(donXin).toContain(
      '<div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái phê duyệt">',
    );
    expect(donXin).toContain(
      'className={`min-h-[44px] min-w-[44px] break-words [overflow-wrap:anywhere] rounded-full border px-4 text-sm font-medium',
    );
  });

  it('summary danh mục và vùng cuộn itemDetails giới hạn bề ngang', () => {
    expect(donXin).toContain(
      '<summary ref={itemDetailsSummaryRef} className="min-h-[44px] cursor-pointer font-semibold text-[#003087] break-words [overflow-wrap:anywhere]',
    );
    expect(donXin).toContain('className="mt-1 max-h-64 overflow-y-auto min-w-0');
  });

  it('wrapper bảng đơn xin cuộn ngang riêng như ChamDiemClient vòng 9', () => {
    expect(donXin).toContain('<div className="mt-4 min-w-0 overflow-x-auto">');
    expect(donXin).not.toContain('<div className="mt-4 min-w-0">');
  });

  it('hàng phê duyệt + gợi ý dài co và bẻ dòng', () => {
    expect(donXin).toContain('<div className="mt-4 flex min-w-0 flex-wrap items-center gap-3">');
    expect(donXin).toContain(
      '<span id="mrqc-don-xin-approve-hint" className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">',
    );
  });
});

describe('MRQC r31 S2 — HangMucClient lưới form/tiêu đề/bàn phím số', () => {
  it('lưới form thêm/sửa có min-w-0 như ChamDiemClient, hàng nút co được', () => {
    expect(hangMuc).toContain('<div className="grid min-w-0 gap-4 md:grid-cols-2">');
    expect(hangMuc).not.toContain('<div className="grid gap-4 md:grid-cols-2">');
    expect(hangMuc).toContain('<div className="flex min-w-0 max-w-full flex-wrap gap-2">');
  });

  it('tiêu đề sửa hạng mục bẻ chuỗi liền của mã hạng mục', () => {
    expect(hangMuc).toContain(
      `className="text-base font-semibold text-slate-900 ${FOCUS} min-w-0 break-words [overflow-wrap:anywhere]"`,
    );
  });

  it('ô Điểm trừ/Thứ tự mở bàn phím số mobile, chữ nhập vẫn 16px qua inputCls', () => {
    expect(hangMuc).toContain('<input required type="number" min="0" step="0.01" value={form.Score} inputMode="decimal"');
    expect(hangMuc).toContain('<input type="number" min="0" step="1" value={form.Px} inputMode="numeric"');
    expect(hangMuc).toContain('px-3 text-base');
    expect(hangMuc).not.toMatch(/<input\b[^>]*\btext-(?:xs|sm)\b/);
    expect(chamDiem).not.toMatch(/<input\b[^>]*\btext-(?:xs|sm)\b/);
  });
});

describe('MRQC r31 S2 — mẫu 3 giữ nguyên ở ba client', () => {
  it('trắng, một xanh #003087, không gradient, không chữ <14px', () => {
    for (const src of [chamDiem, hangMuc, donXin]) {
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src).toContain('#003087');
    }
    expect(chamDiem).toContain('bg-white');
    expect(hangMuc).toContain('bg-white');
    expect(donXin).toContain('bg-white');
  });
});
