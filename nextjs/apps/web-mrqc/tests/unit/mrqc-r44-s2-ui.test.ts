import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 44 — S2 UI mẫu 3, chỉ src/components
 * (HangMucClient r35, BllxTree/DrgGroupForm r40 — không đụng
 * file a11y S3, không aria/live-region).
 * Rà tại nền 3d9733f3e, ba khe thật còn sót:
 * - DrgGroupForm bảng hàng loạt: cột Loại hồ sơ render thô
 *   `Hồ sơ thật ${r.Index}` — Index rỗng/toàn khoảng trắng
 *   (ô Thứ tự đã fallback "—" từ vòng 38, residual vòng 38
 *   ghi rõ chuỗi này bị test dot-1599 ghim nên để lại) thành
 *   "Hồ sơ thật   " cụt đuôi, không fallback tiếng Việt như
 *   mọi ô anh em; Index đệm khoảng trắng cũng hiện nguyên
 *   đệm. Nay trim + fallback "(không rõ số hồ sơ)", ghim
 *   dot-1599 cập nhật theo.
 * - HangMucClient: nút Hủy sửa là flex item trong hàng
 *   flex-wrap kèm break-words/[overflow-wrap:anywhere] nhưng
 *   thiếu min-w-[44px] như mọi nút anh em (Sửa/Xóa/Thử lại)
 *   — màn hẹp/phóng to, nút co theo min-content bẻ chuỗi
 *   xuống dưới đích chạm ngang 44px. Ô nhập mã loại mẫu trực
 *   tiếp nằm trong biểu mẫu role=search (Enter tải hạng mục)
 *   nhưng thiếu enterKeyHint="search" như ô mã trực tiếp
 *   StaffByDuty/DrgGroupForm — bàn phím mobile hiện phím
 *   Enter chung thay vì phím Tìm.
 * - BllxTree: khung gốc, thẻ tìm kiếm và danh sách cây là
 *   khung duy nhất trong các component anh em (HangMucTypes,
 *   NoticeTabs, ManageBrowse, HangMucClient…) thiếu
 *   min-w-0/max-w-full — tên loại/mẫu chuỗi liền dài trong
 *   flex-col ép khung phình tràn ngang mobile thay vì co lại
 *   để nút/nhãn bẻ dòng.
 * Mẫu 3 giữ nguyên: header #003087, menu ngang không sidebar,
 * trắng chủ đạo, một xanh, không gradient/đa màu trang trí,
 * tiếng Việt có dấu, đích chạm 44px, chữ nhập text-base.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const drg = read('src/components/DrgGroupForm.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const tree = read('src/components/BllxTree.tsx');

describe('MRQC r44 S2 — DRG cột Loại hồ sơ Index rỗng có fallback tiếng Việt', () => {
  it('Index rỗng/toàn khoảng trắng hiện fallback, không cụt đuôi', () => {
    expect(drg).toContain(
      "`Hồ sơ thật ${r.Index.trim() ? r.Index.trim() : '(không rõ số hồ sơ)'}`",
    );
    expect(drg).not.toContain('`Hồ sơ thật ${r.Index}`');
  });

  it('ô Thứ tự và nhãn thông điệp vẫn fallback gạch như vòng 38', () => {
    expect(drg).toContain('{cellText(r.Index)}');
    expect(drg).toContain("const cellText = (v: string) => (v && v.trim() !== '' ? v : '—');");
  });
});

describe('MRQC r44 S2 — HangMucClient đích chạm ngang 44px và phím Tìm mobile', () => {
  it('nút Hủy sửa có sàn ngang 44px như nút Sửa/Xóa/Thử lại', () => {
    const at = hangMuc.indexOf('aria-label={`Hủy sửa hạng mục #${form.Id}`}');
    expect(at).toBeGreaterThan(-1);
    const button = hangMuc.slice(at, hangMuc.indexOf('>', at));
    expect(button).toContain('min-h-[44px]');
    expect(button).toContain('min-w-[44px]');
    expect(button).toContain('max-w-full');
    expect(button).toContain('[overflow-wrap:anywhere]');
  });

  it('ô mã loại mẫu trực tiếp gợi ý phím Tìm, giữ 44px/text-base qua inputCls', () => {
    const at = hangMuc.indexOf('name="blmbIdDirect"');
    expect(at).toBeGreaterThan(-1);
    const input = hangMuc.slice(at, hangMuc.indexOf('/>', at));
    expect(input).toContain('enterKeyHint="search"');
    expect(input).toContain('autoComplete="off"');
    expect(hangMuc).toContain(
      "'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base",
    );
  });
});

describe('MRQC r44 S2 — BllxTree khung co chống tràn mobile', () => {
  it('khung gốc, thẻ tìm kiếm và danh sách cây có min-w-0/max-w-full', () => {
    expect(tree).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="bllx-tree">');
    expect(tree).toContain(
      '<div className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4">',
    );
    expect(tree).toContain('<ul className="flex min-w-0 max-w-full flex-col gap-2">');
  });

  it('nút tên loại/mẫu vẫn đích chạm 44px và bẻ chuỗi liền', () => {
    expect(tree).toContain('min-w-[44px]');
    expect(tree).toContain('[overflow-wrap:anywhere]');
  });
});

describe('MRQC r44 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087, không gradient, không text-xs', () => {
    for (const src of [drg, hangMuc, tree]) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
    }
  });
});
