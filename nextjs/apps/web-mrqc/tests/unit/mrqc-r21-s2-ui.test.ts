import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 21 — S2 UI (chỉ src/components, không globals.css/lib/Shell):
 * chống tràn mobile ở màn toàn văn + panel Xem chi tiết.
 *
 * Defect thật (bằng chứng đọc code):
 * - ToanVanHoSo: tiêu đề ghép tên văn bản gốc (blmc, có thể là chuỗi
 *   dài không khoảng trắng) trong flex với nút In — h2 không min-w-0/
 *   bẻ dòng, nút không shrink-0 nên tiêu đề dài đẩy tràn ngang mobile.
 *   Hàng meta là grid nhưng ô không min-w-0, dd không bẻ dòng: số
 *   nhập viện/mã loại/người lập dài không khoảng trắng tràn khỏi thẻ
 *   (các dd khác trong portal đã có break-words + anywhere từ vòng
 *   10/17, riêng toàn văn vòng 18 chưa có).
 * - ManageBrowse (panel Xem chi tiết, dùng ở xem-truoc với trường
 *   Đường dẫn tập tin Mblj — đường dẫn dài không khoảng trắng): dd chỉ
 *   break-words (không bẻ chuỗi liền), ô grid không min-w-0 nên giá
 *   trị dài tràn mobile; tiêu đề Chi tiết + nút Đóng cùng họ flex.
 * - BllxTree (Xem chi tiết loại/mẫu): dd/ô grid/tiêu đề chi tiết cùng
 *   thiếu như trên; nút tên loại/mẫu và dòng Mã loại chứa tên/mã gốc
 *   dài không khoảng trắng, nút không max-w-full/bẻ dòng nên tràn
 *   khỏi thẻ trên mobile.
 * Sửa tối thiểu tại class hiển thị, giữ nguyên dữ liệu/nhãn/hành vi.
 * Mẫu 3 giữ nguyên: trắng, một xanh #003087, chữ >= 14px, không
 * gradient/đa màu. Residual: HTML gốc trong toàn văn có thể mang
 * font-size inline < 14px và bảng cố định bề rộng (cuộn ngang trong
 * khung) — thuộc globals.css (S5) / dữ liệu gốc, ngoài phạm vi slice;
 * tràn mobile thật do web-checker đo sau build.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const toanVan = read('src/components/ToanVanHoSo.tsx');
const browse = read('src/components/ManageBrowse.tsx');
const tree = read('src/components/BllxTree.tsx');
const xemTruoc = read('src/app/ho-so/xem-truoc/page.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('MRQC r21 S2 — toàn văn không tràn mobile vì tên/meta dài liền chuỗi', () => {
  it('tiêu đề ghép blmc bẻ dòng được, nút In không bị ép', () => {
    expect(toanVan).toContain(
      '<h2 className="min-w-0 break-words [overflow-wrap:anywhere] text-lg font-semibold text-[#003087]">',
    );
    expect(toanVan).toContain('inline-flex min-h-[44px] shrink-0 items-center');
  });

  it('4 ô meta min-w-0, dd bẻ chuỗi liền như các dd khác trong portal', () => {
    expect(count(toanVan, '<div className="min-w-0">')).toBe(4);
    expect(
      count(
        toanVan,
        '<dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">',
      ),
    ).toBe(4);
    expect(toanVan).not.toContain('<dd className="text-slate-800">');
  });
});

describe('MRQC r21 S2 — panel Xem chi tiết ManageBrowse bẻ giá trị dài (Mblj)', () => {
  it('trang xem-trước thật sự có trường đường dẫn tập tin dài liền chuỗi', () => {
    expect(xemTruoc).toContain("{ key: 'Mblj', label: 'Đường dẫn tập tin', field: 'Mblj' }");
  });

  it('dd chi tiết + ô grid + tiêu đề/nút Đóng chống tràn', () => {
    expect(browse).toContain(
      '<div key={d.key} className="flex min-w-0 flex-col gap-0.5 border-b border-slate-100 pb-2">',
    );
    expect(browse).toContain(
      '<dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-800">',
    );
    expect(browse).not.toContain('<dd className="break-words text-sm text-slate-800">');
    expect(browse).toContain(
      '<h2 className="min-w-0 break-words [overflow-wrap:anywhere] text-lg font-semibold text-slate-900">Chi tiết</h2>',
    );
    expect(browse).toContain('className="shrink-0"');
  });
});

describe('MRQC r21 S2 — Xem chi tiết loại/mẫu BllxTree chống tràn mobile', () => {
  it('nút tên loại/mẫu (kể cả mẫu chưa ghép) và dòng mã loại bẻ dòng', () => {
    expect(tree).toContain(
      'className="min-h-[44px] min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-left text-base font-semibold text-slate-900',
    );
    expect(
      count(
        tree,
        'min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] text-left text-sm',
      ),
    ).toBe(2);
    expect(tree).toContain(
      '<span className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">',
    );
  });

  it('panel chi tiết: tiêu đề, ô grid và dd cùng chống tràn, nút Đóng không bị ép', () => {
    expect(tree).toContain(
      '<h2 id="mrqc-bllx-detail-heading" className="min-w-0 break-words [overflow-wrap:anywhere] text-lg font-semibold text-slate-900">',
    );
    expect(tree).toContain(
      '<div key={label} className="flex min-w-0 flex-col gap-0.5 border-b border-slate-100 pb-2">',
    );
    expect(tree).toContain(
      '<dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-800">',
    );
    expect(tree).not.toContain('<dd className="break-words text-sm text-slate-800">');
    expect(tree).toContain('className="shrink-0"');
  });
});

describe('MRQC r21 S2 — mẫu 3 giữ nguyên ở 3 component đã sửa', () => {
  it('không chữ <14px, không gradient, xanh #003087, nền trắng', () => {
    for (const src of [toanVan, browse, tree]) {
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src).not.toContain('gradient');
      expect(src).toContain('#003087');
      expect(src).toContain('bg-white');
    }
  });
});
