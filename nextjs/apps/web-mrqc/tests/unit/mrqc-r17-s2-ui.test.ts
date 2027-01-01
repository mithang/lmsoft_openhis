import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 17 — S2 UI (chỉ src/app/nguoi-dung, không globals.css/lib):
 * hiển thị người dùng còn gộp/đệm trắng sau vòng 12–16.
 *
 * Defect thật (bằng chứng đọc code):
 * - Chi tiết: nhãn 'Trạng thái khóa' gộp cả zt (Đang dùng/Ngừng dùng
 *   là trạng thái TÀI KHOẢN, không phải khóa) trong ngoặc, zt rỗng
 *   thì mất hẳn dòng trạng thái tài khoản; mã zt lạ đệm trắng hiện
 *   'Mã trạng thái  7 ' nguyên đệm. Danh sách cùng họ: hai trạng
 *   thái dính ngoặc 'Không khóa (Đang dùng)' không rõ phần nào là gì.
 * - Khoa (danh sách + chi tiết): tên đệm char hiện nguyên đệm, mã
 *   khoa rỗng hiện 'Khoa Nội (—)', mã đệm hiện '( KS01 )'; tên khoa
 *   rỗng thì mã đệm cũng hiện nguyên đệm qua text().
 * - Tổ chức (danh sách + chi tiết): tên đệm trắng hiện nguyên đệm
 *   dù đã trim để xét rỗng (các bảng khác đã trim khi hiển thị).
 * - dd chi tiết dùng break-all: chữ tiếng Việt bị bẻ giữa âm tiết
 *   bất kỳ trên mobile dù có khoảng trắng để xuống dòng; các ô khác
 *   đã dùng break-words + [overflow-wrap:anywhere] từ vòng 10.
 * Sửa tối thiểu tại chỗ hiển thị, giữ nguyên nhãn mã đã xác minh
 * (Đang dùng/Ngừng dùng, mã lạ ghi 'Mã trạng thái …'), không bịa
 * bảng dịch, không đổi field/value gửi đi. Mẫu 3 giữ nguyên: một
 * xanh #003087, không gradient/đa màu, chữ >= 14px.
 * LƯU Ý parent khi merge: 4 test cũ ghim nguyên văn biểu thức cũ
 * cần cập nhật sang biểu thức mới (ngoài phạm vi slice này):
 * dot1451 + mrqc-r10-s2 (tổ chức chưa trim), mrqc-r14-s2 dòng
 * 50/52 ('Mã trạng thái ${r.zt}'/'${row.zt}' chưa trim),
 * dot1865 dòng 55 ('${row.zt?.trim() ?' hậu tố gộp trong ngoặc).
 * Residual: số đếm/phân trang danh sách chưa formatNumber như trang
 * chủ (ghim e2e 'Tổng số: 5 / 6' ngoài phạm vi); tràn mobile thật
 * do web-checker đo sau build.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const users = read('src/app/nguoi-dung/UsersClient.tsx');
const detail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');

describe('MRQC r17 S2 — trạng thái khóa tách khỏi trạng thái tài khoản', () => {
  it('chi tiết: hai dòng riêng, zt rỗng hiện —, mã lạ đã trim', () => {
    expect(detail).toContain('<Field label="Trạng thái khóa" value={lockText(row.locked)} />');
    expect(detail).toContain(
      "value={row.zt?.trim() ? (row.zt.trim() === '1' ? 'Đang dùng' : row.zt.trim() === '0' ? 'Ngừng dùng' : `Mã trạng thái ${row.zt.trim()}`) : '—'}",
    );
    expect(detail).toContain('label="Trạng thái tài khoản"');
    // Không còn gộp zt trong ngoặc dưới nhãn khóa, không mã đệm nguyên văn.
    expect(detail).not.toContain('`Mã trạng thái ${row.zt}`');
    expect(detail).not.toContain("lockText(row.locked)}${row.zt");
  });

  it('danh sách: hai trạng thái ngăn bằng dấu chấm giữa, mã lạ đã trim', () => {
    expect(users).toContain(
      "{r.zt?.trim() ? ` · ${r.zt.trim() === '1' ? 'Đang dùng' : r.zt.trim() === '0' ? 'Ngừng dùng' : `Mã trạng thái ${r.zt.trim()}`}` : ''}",
    );
    expect(users).not.toContain('`Mã trạng thái ${r.zt}`');
  });
});

describe('MRQC r17 S2 — khoa/tổ chức không hiện đệm trắng hay (—)', () => {
  it('khoa danh sách + chi tiết: trim tên/mã, mã rỗng không thêm ngoặc', () => {
    expect(users).toContain(
      "r.departmentName?.trim() ? (r.departmentCode?.trim() ? `${r.departmentName.trim()} (${r.departmentCode.trim()})` : r.departmentName.trim()) : text(r.departmentCode?.trim())",
    );
    expect(detail).toContain(
      "row.departmentName?.trim() ? (row.departmentCode?.trim() ? `${row.departmentName.trim()} (${row.departmentCode.trim()})` : row.departmentName.trim()) : text(row.departmentCode?.trim())",
    );
    expect(users).not.toContain('`${r.departmentName} (${text(r.departmentCode)})`');
    expect(detail).not.toContain('`${row.departmentName} (${text(row.departmentCode)})`');
  });

  it('tổ chức danh sách + chi tiết: hiển thị tên đã trim, rỗng vẫn —', () => {
    expect(users).toContain("r.organizeName?.trim() ? r.organizeName.trim() : '—'");
    expect(detail).toContain(
      "row.organizeName?.trim() ? row.organizeName.trim() : '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'",
    );
  });
});

describe('MRQC r17 S2 — dd chi tiết bẻ dòng như các ô khác, mẫu 3', () => {
  it('dd dùng break-words + anywhere, không break-all giữa âm tiết', () => {
    expect(detail).toContain(
      '<dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-900">{value}</dd>',
    );
    expect(detail).not.toContain('break-all');
  });

  it('không chữ <14px, không gradient, một xanh #003087', () => {
    for (const src of [users, detail]) {
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src).not.toContain('gradient');
      expect(src).toContain('#003087');
    }
  });
});
