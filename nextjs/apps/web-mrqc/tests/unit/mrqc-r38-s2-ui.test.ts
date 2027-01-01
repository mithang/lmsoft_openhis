import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 38 — S2 UI mẫu 3, chỉ src/components.
 * Rà tại nền b9d68d8af, ba lỗi thật còn sót chưa vòng S2 nào chạm:
 * - BllxTree dòng đếm (role=status) chèn nguyên từ khóa người
 *   dùng gõ vào câu "Khớp tìm kiếm …" nhưng <p> không có lớp bẻ
 *   chuỗi: dán mã/đường dẫn dài không khoảng trắng vào ô tìm là
 *   dòng đếm ép tràn ngang mobile. Mọi dòng đếm anh em có chèn
 *   từ khóa (SysConfig/SsoAdminGrids/ManageBrowse/HangMuc/
 *   ChamDiem) đều đã break-words + [overflow-wrap:anywhere].
 * - BllxTree nút tên loại chỉ min-h-[44px] + min-w-0, không đệm
 *   ngang: loại không tên lẫn mã hiện "—" (fmt), loại tên/mã một
 *   ký tự ngắn — đích chạm ngang chỉ rộng bằng chữ (~16px với
 *   dấu gạch), dưới chuẩn 44px hai chiều các vòng 31/36 đã áp
 *   cho nút Thử lại/lọc/Đăng xuất/tab. Nút mở/thu cạnh nó đã
 *   min-w-[44px]. Thêm min-w-[44px] cuối className (giữ nguyên
 *   chuỗi vòng 21 ghim): CSS build sẵn xếp .min-w-[44px] sau
 *   .min-w-0 nên sàn 44px thắng cascade, tên dài vẫn co/bẻ dòng
 *   nhờ break-anywhere + max-w-full. Nút mẫu con nhãn tối thiểu
 *   "↳ — (—)" đã rộng hơn 44px theo cấu tạo nên không sửa.
 * - DrgGroupForm bảng hàng loạt: mọi ô qua cellText (rỗng hiện
 *   "—", vòng 16/32) trừ ô Thứ tự render thô {r.Index} — Index
 *   rỗng/toàn khoảng trắng là ô trống trơn, trái chú thích trên
 *   bảng; nhãn thông điệp "hồ sơ ${r.Index}" cũng cụt đuôi.
 *   Qua cellText như các ô còn lại. Chuỗi "Hồ sơ thật ${r.Index}"
 *   ở cột Loại hồ sơ bị test dot-1599 ghim nên để residual.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, không
 * gradient/đa màu trang trí, tiếng Việt có dấu; ô nhập hai màn
 * đã min-h 44px + text-base (16px), khóa regression.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const tree = read('src/components/BllxTree.tsx');
const drg = read('src/components/DrgGroupForm.tsx');

describe('MRQC r38 S2 — BllxTree dòng đếm không tràn chuỗi liền mobile', () => {
  it('dòng đếm chèn từ khóa có lớp bẻ chuỗi liền, giữ role=status', () => {
    expect(tree).toContain('Khớp tìm kiếm “${query.trim()}”');
    expect(tree).toContain(
      '<p className="mb-2 mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600" role="status" data-testid="bllx-tree-count">',
    );
    expect(tree).not.toContain(
      '<p className="mb-2 mt-4 text-sm text-slate-600" role="status" data-testid="bllx-tree-count">',
    );
  });

  it('nút tên loại đích chạm ngang tối thiểu 44px, vẫn bẻ chuỗi dài', () => {
    // Chuỗi vòng 21 ghim giữ nguyên; sàn ngang thêm ở cuối className.
    expect(tree).toContain(
      'className="min-h-[44px] min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-left text-base font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px]"',
    );
  });
});

describe('MRQC r38 S2 — DRG hàng loạt ô Thứ tự rỗng có fallback', () => {
  it('ô Thứ tự qua cellText như trạng thái/mã, không render thô', () => {
    expect(drg).toContain(
      '<td className="break-words [overflow-wrap:anywhere] py-2 pr-2 font-medium">{cellText(r.Index)}</td>',
    );
    expect(drg).not.toContain('>{r.Index}</td>');
  });

  it('nhãn thông điệp theo hồ sơ không cụt đuôi khi Index rỗng', () => {
    // MRQC r51 S2: Index rỗng có fallback tiếng Việt, không "hồ sơ —".
    expect(drg).toContain("label={`hồ sơ ${r.Index.trim() ? r.Index.trim() : '(không rõ số hồ sơ)'}`}");
    expect(drg).not.toContain('label={`hồ sơ ${r.Index}`}');
  });

  it('cellText vẫn là fallback gạch cho ô rỗng', () => {
    expect(drg).toContain("const cellText = (v: string) => (v && v.trim() !== '' ? v : '—');");
  });
});

describe('MRQC r38 S2 — mẫu 3 và chữ nhập khóa regression', () => {
  it('một xanh #003087, không gradient ở hai màn sửa', () => {
    for (const src of [tree, drg]) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('gradient');
    }
  });

  it('ô nhập hai màn min-h 44px và chữ 16px (text-base)', () => {
    for (const src of [tree, drg]) {
      expect(src).toContain('min-h-[44px]');
      expect(src).toMatch(/text-base/);
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-5])px\]/);
    }
  });
});
