import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 16 — S2 UI (src/app/nhom-drg + components/DrgGroupForm
 * hiển thị): cụm Nhóm DRG còn sót.
 *
 * Defect thật (bằng chứng đọc code):
 * - Bảng kết quả hàng loạt render nguyên văn {r.status}/{r.mdc}/
 *   {r.adrg}/{r.drg}: bộ xử lý không trả mã (rỗng/chỉ khoảng
 *   trắng, ví dụ hồ sơ không vào được nhóm) thì ô trống trơn,
 *   không phân biệt được "không có mã" với lỗi tải. Thẻ tra một
 *   hồ sơ (GroupCodes) đã hiện '— (bộ xử lý không trả mã)' từ
 *   dot-1599 nhưng bảng hàng loạt chưa theo.
 * - Viết tắt MDC/ADRG xuất hiện lần đầu ở thẻ mã/tiêu đề cột mà
 *   chưa được giải thích ở đâu trên trang (đoạn giới thiệu chỉ
 *   giải thích DRG); dấu '—' trong bảng cũng chưa có chú thích.
 * - Ô trạng thái/mã trong bảng hàng loạt không có break-words/
 *   [overflow-wrap:anywhere]: mã/trạng thái dài không khoảng
 *   trắng ép bảng rộng hơn khung cuộn trên mobile (ô chẩn đoán
 *   bảng đầu vào đã bẻ dòng từ vòng 11, bảng này chưa).
 * Sửa tối thiểu: ô rỗng hiện '—' kèm chú thích ngay trên bảng,
 * giải thích MDC/ADRG ở đoạn giới thiệu đầu trang (lần đầu xuất
 * hiện), bẻ dòng mọi ô dữ liệu hàng loạt. Không bịa bảng dịch
 * mã: chỉ giải thích tên gọi phân tầng DRG chuẩn, giữ nguyên
 * mã/trạng thái nguyên văn của bộ xử lý.
 * Mẫu 3 giữ nguyên: một xanh #003087, không gradient/đa màu,
 * chữ >= 14px, tiêu đề cột cũ giữ nguyên (test r11).
 * Residual: tràn mobile thật do web-checker đo sau build.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const drg = read('src/components/DrgGroupForm.tsx');
const page = read('src/app/nhom-drg/page.tsx');

describe('MRQC r16 S2 — bảng DRG hàng loạt: ô rỗng không trống trơn', () => {
  it('trạng thái/mã rỗng hoặc chỉ khoảng trắng hiện dấu gạch có chú thích', () => {
    expect(drg).toContain("const cellText = (v: string) => (v && v.trim() !== '' ? v : '—');");
    expect(drg).toContain('{cellText(r.status)}');
    expect(drg).toContain('{cellText(r.mdc)}');
    expect(drg).toContain('{cellText(r.adrg)}');
    expect(drg).toContain('{cellText(r.drg)}');
    expect(drg).not.toContain('>{r.status}</td>');
    expect(drg).not.toContain('>{r.mdc}</td>');
    expect(drg).toContain('Ô ghi “—” nghĩa là bộ xử lý không trả trạng thái/mã cho hồ sơ đó.');
  });

  it('mọi ô dữ liệu hàng loạt bẻ dòng chuỗi dài không khoảng trắng', () => {
    for (const cell of ['cellText(r.status)', 'cellText(r.mdc)', 'cellText(r.adrg)', 'cellText(r.drg)']) {
      expect(drg).toContain(`className="break-words [overflow-wrap:anywhere] py-2 pr-2`);
      expect(drg).toContain(cell);
    }
    expect(drg).toContain(
      '<td className="break-words [overflow-wrap:anywhere] py-2 pr-2 font-semibold">{cellText(r.drg)}</td>',
    );
  });

  it('giữ nguyên tiêu đề cột và khung cuộn ngang vòng 11', () => {
    for (const col of ['Thứ tự', 'Trạng thái xử lý', 'MDC', 'ADRG', 'DRG', 'Loại hồ sơ']) {
      expect(drg).toContain(`>${col}</th>`);
    }
    // r24 S3: khung cuộn thêm role/tabIndex a11y sau className.
    expect(drg).toContain('<div className="mt-4 min-w-0 max-w-full overflow-x-auto');
  });
});

describe('MRQC r16 S2 — viết tắt MDC/ADRG giải thích lần đầu', () => {
  it('đoạn giới thiệu đầu trang giải thích MDC và ADRG bên cạnh DRG', () => {
    expect(page).toContain('nhóm chẩn đoán liên quan (DRG)');
    expect(page).toContain('MDC là nhóm chẩn đoán chính');
    expect(page).toContain('ADRG là nhóm chẩn đoán liên quan kề');
  });
});

describe('MRQC r16 S2 — mẫu 3 giữ nguyên', () => {
  it('một xanh #003087, không gradient, chữ không dưới 14px trong cụm sửa', () => {
    expect(drg).not.toMatch(/gradient/);
    expect(page).not.toMatch(/gradient/);
    expect(drg).not.toMatch(/text-\[(1[0-3]|[0-9])px\]|text-xs/);
    expect(page).not.toMatch(/text-\[(1[0-3]|[0-9])px\]|text-xs/);
  });
});
