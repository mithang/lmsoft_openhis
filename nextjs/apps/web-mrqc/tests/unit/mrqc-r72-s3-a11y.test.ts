import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 72 — S3 tiếp cận (a11y), nền 68e8ad95f, phạm vi duy
 * nhất StaffByDuty + test này; không chạm Shell.tsx/globals.css/
 * lib session/component khác, không đổi endpoint/payload/logic
 * tải/lọc, chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3.
 * Ma trận 47/47, review 72/100. Đây là residual vòng 71 ghi rõ:
 * StaffByDuty là component duy nhất còn aria-disabled mà không
 * một aria-describedby nào (rà toàn bộ src: mọi component khác
 * có aria-disabled đều đã có describedby lý do khóa).
 *
 * Khiếm khuyết thật còn sót (rà vùng sống luôn mounted, focus
 * không rơi body, Label-in-Name khi bận, aria-describedby lý do
 * khóa — phần đúng khóa hồi quy bên dưới): nút gửi "Tìm nhân
 * viên" và nút "Thử lại" của StaffByDuty aria-disabled khi đang
 * tải nhưng không trỏ tới vùng status dòng đếm — vùng đó đã có
 * đúng câu lý do cho cả ba trạng thái khóa ("Đang tải danh sách
 * nhân viên…" lần đầu, "Đang thử lại tải danh sách nhân viên…"
 * khi thử lại sau lỗi, "đang tải lại, danh sách bên dưới là của
 * lần tìm trước" khi tải lại sau lần tìm thành công) nhưng chưa
 * có id, nên trình đọc màn hình chỉ nghe "Đang xử lý… tìm nhân
 * viên, mờ" mà không biết vì sao nút khóa. Sửa theo mẫu vòng
 * 70/71: id cố định mrqc-staff-by-duty-status bọc ngoài thẻ p
 * status bằng div (giữ nguyên văn chuỗi thẻ p các vòng trước
 * ghim, không assertion cũ nào phải cập nhật), hai nút bị khóa
 * aria-describedby trỏ tới đó khi loading, rảnh thì bỏ
 * describedby. AppButton truyền ...rest xuống button thật nên
 * describedby tới được DOM; nút Thử lại là button gốc.
 *
 * Đã rà, đúng sẵn, không sửa: vùng alert/status luôn mounted
 * (vòng 41), câu đang tải trong status (vòng 55), cứu focus khi
 * thử lại thành công chuyển tới dòng đếm (vòng 26),
 * Label-in-Name nút gửi/Thử lại khi bận (vòng 41/53),
 * aria-disabled thay disabled gốc giữ focus.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc StaffByDuty; nền dựng bằng git show 68e8ad95f
 * StaffByDuty chép đè, không stash, test này để ngoài lúc đo
 * nền): nền 112 file, 848 test/136 FAIL đỏ sẵn; sau sửa 113
 * file gồm test này, 854 test/136 FAIL — đối chiếu theo tên
 * test hai tập FAIL giống hệt nhau, 0 FAIL mới, 0 FAIL hết, +6
 * test mới xanh; test này đỏ trước sửa 3/6 (3 khóa hồi quy
 * xanh), xanh sau sửa 6/6. Không assertion cũ nào bị chạm nên
 * parent không cần cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước.
 */
const staff = readFileSync(join(process.cwd(), 'src/components/StaffByDuty.tsx'), 'utf8');

describe('MRQC r72 S3 a11y — StaffByDuty nút bị khóa nghe được lý do', () => {
  it('vùng status dòng đếm có id để làm đích aria-describedby', () => {
    expect(staff).toContain('<div id="mrqc-staff-by-duty-status">');
    // Thẻ p status cũ nguyên vẹn trong div bọc (chuỗi ghim vòng 41/55).
    expect(staff).toContain('ref={resultCountRef} tabIndex={-1}');
    expect(staff).toContain('role="status" aria-busy={loading || undefined}');
  });

  it('nút gửi aria-describedby trỏ vùng status khi đang tải, rảnh thì bỏ', () => {
    expect(staff).toContain(
      "aria-label={loading ? 'Đang xử lý… tìm nhân viên' : 'Tìm nhân viên'} aria-describedby={loading ? 'mrqc-staff-by-duty-status' : undefined}",
    );
  });

  it('nút Thử lại aria-describedby trỏ vùng status khi đang tải, rảnh thì bỏ', () => {
    expect(staff).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách nhân viên' : 'Thử lại tải danh sách nhân viên'} aria-describedby={loading ? 'mrqc-staff-by-duty-status' : undefined}",
    );
  });

  it('câu lý do trong vùng được trỏ tới đủ cả ba trạng thái khóa', () => {
    // Tải lần đầu.
    expect(staff).toContain("'Đang tải danh sách nhân viên…'");
    // Thử lại sau lỗi.
    expect(staff).toContain("'Đang thử lại tải danh sách nhân viên…'");
    // Tải lại sau lần tìm thành công (dòng đếm kèm câu đang tải lại).
    expect(staff).toContain(
      "' — đang tải lại, danh sách bên dưới là của lần tìm trước'",
    );
  });

  it('hồi quy: vùng sống luôn mounted, Label-in-Name khi bận, cứu focus giữ nguyên', () => {
    expect(staff).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(staff).toContain("{loading ? 'Đang xử lý…' : 'Tìm nhân viên'}");
    expect(staff).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
    expect(staff).toContain('requestAnimationFrame(() => resultCountRef.current?.focus())');
    expect(staff).toContain('aria-disabled={loading || undefined}');
  });

  it('không disabled gốc làm rơi focus (chỉ aria-disabled + guard handler)', () => {
    expect(staff).not.toMatch(/\sdisabled=[{"]/);
    expect(staff).toContain('if (loading) return;');
    expect(staff).toContain('if (!loading) void load(requestedFor ?? { dutyCode, keyword });');
  });
});
