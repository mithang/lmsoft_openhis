import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 75 — S3 tiếp cận (a11y), nền 62a153a86, phạm vi duy
 * nhất SysConfigClient + test này; không chạm Shell.tsx/
 * globals.css/lib/component của S2, không đổi endpoint/payload/
 * logic tải/lưu, chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu,
 * mẫu 3. Ma trận 47/47 hiệu dụng (DCWriter loại trừ),
 * review 75/100.
 *
 * Khiếm khuyết thật còn sót (residual vòng 74 ghi rõ): ba nút
 * khóa của SysConfigClient — Truy vấn và Thử lại khi đang tải,
 * Lưu cấu hình khi đang lưu — khóa bằng aria-disabled +
 * aria-busy nhưng không có aria-describedby lý do khóa, cùng
 * lớp đã sửa ở DonXinClient vòng 74, PatientSearch vòng 73,
 * StaffByDuty vòng 72, LoginForm/LogoutButton vòng 70. Câu lý
 * do tải đã sẵn trong vùng status dòng đếm luôn mounted (vòng
 * 46/55: "Đang tải danh sách cấu hình…" / "Đang thử lại tải
 * danh sách cấu hình…" / hậu tố "đang tải lại") nhưng vùng đó
 * chưa có id nên hai nút tải không trỏ tới được; nút Lưu thì
 * vùng status thông báo đã lưu trống suốt lúc lưu (msg bị xóa
 * khi bắt đầu lưu) nên chưa có câu lý do nào để trỏ tới: trình
 * đọc màn hình chỉ nghe tên nút đổi + "mờ" mà không biết vì
 * sao bấm không phản hồi. Sửa theo mẫu vòng 72/74 + 70: div
 * bọc có id cố định quanh thẻ p dòng đếm (giữ nguyên văn thẻ p
 * các vòng trước ghim), hai nút tải aria-describedby trỏ tới
 * đó khi bận; thêm span status sr-only luôn mounted nói lý do
 * khóa lưu, nút Lưu trỏ tới khi bận; rảnh thì bỏ describedby.
 * Label-in-Name khi bận đã đúng sẵn cả ba nút (chữ hiện và tên
 * truy cập cùng bắt đầu "Đang tải…"/"Đang xử lý…"/"Đang
 * lưu…", vòng 36/51/53) nên chỉ ghim lại, không sửa.
 *
 * Đã rà, đúng sẵn, không sửa: vùng alert/status luôn mounted
 * (vòng 36/46), câu đang thử lại trong dòng đếm (vòng 55), cứu
 * focus khi thử lại thành công (vòng 26), aria-disabled thay
 * disabled gốc giữ focus không rơi body, aria-describedby lỗi
 * tại chỗ của hai ô Mã/Giá trị (vòng 10).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y; nền dựng bằng
 * git show 62a153a86 SysConfigClient chép đè + test này để
 * ngoài lúc đo nền, không stash): nền 72 file, 550 test, 111
 * FAIL đỏ sẵn; sau sửa 73 file gồm test này, 556 test, đúng
 * cùng tập 111 FAIL theo tên test, +6 test mới xanh, 0 FAIL
 * mới, 0 FAIL hết. Test này đỏ trước sửa 5/6 (1 khóa hồi quy
 * xanh), xanh sau sửa 6/6. Không assertion cũ nào bị chạm
 * (div bọc giữ nguyên văn thẻ p, describedby thêm sau
 * aria-busy, span sr-only mới không đổi chữ nhìn thấy) nên
 * parent không cần cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước.
 */
const sysConfig = readFileSync(join(process.cwd(), 'src/components/SysConfigClient.tsx'), 'utf8');

describe('MRQC r75 S3 a11y — SysConfig ba nút khóa nghe được lý do', () => {
  it('vùng status dòng đếm có id để làm đích aria-describedby', () => {
    expect(sysConfig).toContain('<div id="mrqc-sysconfig-result-status">');
    // Thẻ p dòng đếm cũ nguyên vẹn trong div bọc (chuỗi ghim vòng 26/46/55).
    expect(sysConfig).toContain(
      '<p ref={resultCountRef} tabIndex={-1} className="mb-2 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]" role="status" aria-busy={loading || undefined}>',
    );
    expect(sysConfig).toContain("'Đang thử lại tải danh sách cấu hình…'");
    expect(sysConfig).toContain("'Đang tải danh sách cấu hình…'");
  });

  it('nút Truy vấn aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(sysConfig).toContain(
      "aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-sysconfig-result-status' : undefined} aria-label={loading ? 'Đang tải… danh sách cấu hình' : undefined}",
    );
    expect(sysConfig).toContain("{loading ? 'Đang tải…' : 'Truy vấn'}");
  });

  it('nút Thử lại aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(sysConfig).toContain(
      "aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-sysconfig-result-status' : undefined} className=",
    );
    expect(sysConfig).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách cấu hình' : 'Thử lại tải danh sách cấu hình'}",
    );
    expect(sysConfig).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
  });

  it('vùng status lý do khóa lưu sr-only luôn mounted, chỉ có chữ khi đang lưu', () => {
    expect(sysConfig).toContain('<span id="mrqc-sysconfig-save-status" role="status" className="sr-only">');
    expect(sysConfig).toContain("{busy ? 'Đang lưu cấu hình, vui lòng chờ…' : ''}");
    // Không bọc trong điều kiện busy/msg — luôn mounted như mẫu vòng 70.
    expect(sysConfig).not.toMatch(/\{busy \? \(\s*<span id="mrqc-sysconfig-save-status"/);
    expect(sysConfig).not.toMatch(/\{msg \? \(\s*<span id="mrqc-sysconfig-save-status"/);
  });

  it('nút Lưu cấu hình aria-describedby trỏ vùng lý do khóa khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(sysConfig).toContain(
      "aria-busy={busy || undefined} aria-describedby={busy ? 'mrqc-sysconfig-save-status' : undefined} aria-label={busy ? 'Đang lưu… cấu hình' : undefined}",
    );
    expect(sysConfig).toContain("{busy ? 'Đang lưu…' : 'Lưu cấu hình'}");
  });

  it('hồi quy: không disabled gốc làm rơi focus, guard handler, cứu focus và describedby lỗi ô giữ nguyên', () => {
    expect(sysConfig).not.toMatch(/\sdisabled=[{"]/);
    expect(sysConfig).toContain('onSubmit={(e) => { e.preventDefault(); if (loading) return; void load(keyword); }}');
    expect(sysConfig).toContain('onClick={() => { if (!loading) void load(requestedKeyword); }}');
    expect(sysConfig).toContain('if (busy) return;');
    expect(sysConfig).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(sysConfig).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
    expect(sysConfig).toContain("aria-describedby={fieldError === 'code' ? 'mrqc-sysconfig-error' : undefined}");
    expect(sysConfig).toContain("aria-describedby={fieldError === 'value' ? 'mrqc-sysconfig-error' : undefined}");
  });
});
