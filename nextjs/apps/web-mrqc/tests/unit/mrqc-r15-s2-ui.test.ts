import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 15 — S2 UI (chỉ src/app, không globals.css): giá trị
 * rỗng / chỉ khoảng trắng (cột char đệm hệ gốc) hiện trống khó hiểu.
 *
 * Defect thật (bằng chứng đọc code + schema):
 * - Dashboard cách dùng thuốc: DrugUsageSchema cho yfCode/yfmc là
 *   string thường, py/yplx/zt là nullable string — '' hoặc '   '
 *   qua được schema. Render cũ: yfCode/yfmc hiện nguyên văn (ô
 *   trống), py chỉ fallback khi null/undefined ('' hiện trống),
 *   yplx/zt chỉ khoảng trắng là truthy nên hiện 'Mã loại    ' /
 *   'Mã hiệu lực    ' (mã trống), mã đệm ' 1' không khớp '1' nên
 *   thuốc tây bị ghi 'Mã loại  1' lệch nghĩa.
 * - Thẻ "Thuốc đông y" khi lọc thuốc tây hiện số lớn '—' trơ:
 *   trình đọc màn hình đọc dấu gạch/không đọc gì, không nói
 *   "không áp dụng" (subtitle có giải thích nhưng số vẫn trơ).
 * - Chọn cơ sở: org.name / operator.userCode rỗng hoặc chỉ khoảng
 *   trắng hiện ô trống thay vì fallback '— (chưa xác định…)';
 *   dd chỉ break-words, tên cơ sở/mã dài không khoảng trắng có
 *   thể ép tràn ngang mobile (các bảng khác đã dùng
 *   [overflow-wrap:anywhere] từ vòng 10).
 * Sửa tối thiểu: trim + rỗng thành '—' ngay ở dữ liệu hiển thị,
 * giữ nguyên nhãn mã đã xác minh vòng 14 ('Mã loại …', thuốc
 * tây/đông y, hiệu lực/ngừng dùng), không bịa bảng dịch mã.
 * Mẫu 3 giữ nguyên: một xanh #003087, không gradient/đa màu,
 * chữ >= 14px.
 * Residual: nhãn/giá trị trong src/components do worker khác;
 * tràn mobile thật do web-checker đo sau build.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const dashboard = read('src/app/page.tsx');
const chonCoSo = read('src/app/chon-co-so/page.tsx');

describe('MRQC r15 S2 — dashboard: rỗng/đệm khoảng trắng không hiện trống', () => {
  it('chuẩn hóa yfCode/yfmc/py/yplx/zt trước khi render bảng', () => {
    expect(dashboard).toContain('yfCode: r.yfCode.trim() || \'—\'');
    expect(dashboard).toContain('yfmc: r.yfmc.trim() || \'—\'');
    expect(dashboard).toContain('py: r.py?.trim() || undefined');
    expect(dashboard).toContain('yplx: r.yplx?.trim() || undefined');
    expect(dashboard).toContain('zt: r.zt?.trim() || undefined');
  });

  it('giữ nguyên nhãn mã đã xác minh vòng 14, không bịa dịch mã', () => {
    expect(dashboard).toContain("r.yplx === '1' ? 'Thuốc tây' : r.yplx === '2' ? 'Thuốc đông y'");
    expect(dashboard).toContain("r.yplx ? `Mã loại ${r.yplx}` : '—'");
    expect(dashboard).toContain("r.zt ? `Mã hiệu lực ${r.zt}` : '—'");
    expect(dashboard).toContain("r.zt === '0' ? 'Ngừng dùng'");
  });

  it('thẻ thuốc đông y không áp dụng: dấu gạch có chữ cho trình đọc màn hình', () => {
    expect(dashboard).toContain('<span aria-hidden="true">—</span>');
    expect(dashboard).toContain('<span className="sr-only">Không áp dụng khi đang lọc thuốc tây</span>');
    expect(dashboard).not.toContain("{yplx === 1 ? '—' :");
    // Đếm đông y cũng trim mã đệm, khớp nhãn bảng.
    expect(dashboard).toContain("drugs.filter((d) => d.yplx?.trim() === '2').length");
  });
});

describe('MRQC r15 S2 — chọn cơ sở: rỗng hiện fallback, chống tràn ngang', () => {
  it('tên cơ sở và tài khoản trim trước, rỗng thành fallback có chữ', () => {
    expect(chonCoSo).toContain('const orgName = org?.name?.trim() ? org.name.trim() : undefined;');
    expect(chonCoSo).toContain("{orgName ?? '— (chưa xác định được từ dữ liệu trả về)'}");
    expect(chonCoSo).toContain('const accountCode = operator.userCode?.trim() ? operator.userCode.trim() : undefined;');
    expect(chonCoSo).toContain("{accountCode ?? '—'}");
    expect(chonCoSo).not.toContain("{org?.name ??");
    expect(chonCoSo).not.toContain("{operator.userCode ?? '—'}");
  });

  it('dd tên cơ sở/tài khoản chống tràn ngang mobile như các bảng khác', () => {
    const ddCount = chonCoSo.split('className="min-w-0 break-words [overflow-wrap:anywhere]"').length - 1;
    expect(ddCount).toBe(2);
  });
});

describe('MRQC r15 S2 — mẫu 3 giữ nguyên', () => {
  it('không gradient, không chữ <14px, một xanh #003087', () => {
    for (const src of [dashboard, chonCoSo]) {
      expect(src).not.toMatch(/gradient/i);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]|text-xs\b/);
    }
    expect(dashboard).toContain('#003087');
  });
});
