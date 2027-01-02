import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 76 — S3 tiếp cận (a11y), nền 5a8dbeb9e, phạm vi duy
 * nhất ChamDiemClient + test này; tránh SysConfigClient (S2 đang
 * sửa), không chạm Shell.tsx/globals.css/lib/docs, không đổi
 * endpoint/payload/logic tải/lưu, chữ nhìn thấy giữ nguyên,
 * tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47 hiệu dụng (DCWriter
 * loại trừ), review 76/100.
 *
 * Khiếm khuyết thật còn sót: cả bốn nút khóa của ChamDiemClient
 * — Tải bảng chấm điểm và Thử lại tải bảng khi đang tải, Thử lại
 * tải danh sách loại mẫu khi đang thử lại, Lưu điểm chấm khi
 * đang lưu — khóa bằng aria-disabled + aria-busy nhưng không có
 * aria-describedby lý do khóa, cùng lớp đã sửa ở SysConfigClient
 * vòng 75, DonXinClient vòng 74, PatientSearch vòng 73,
 * StaffByDuty vòng 72, LoginForm/LogoutButton vòng 70. Câu lý do
 * tải bảng đã sẵn trong vùng status dòng đếm luôn mounted (vòng
 * 68: "Đang tải bảng chấm điểm…" / "Đang thử lại tải bảng chấm
 * điểm…" / hậu tố "đang tải lại") nhưng vùng đó chưa có id nên
 * hai nút tải không trỏ tới được; nút Thử lại loại mẫu và nút
 * Lưu thì chưa có vùng nào nói lý do khóa (khối lỗi loại mẫu
 * giữ nguyên thông điệp lỗi cũ suốt lúc thử lại, thông báo đã
 * lưu bị xóa khi bắt đầu lưu): trình đọc màn hình chỉ nghe tên
 * nút đổi + "mờ" mà không biết vì sao bấm không phản hồi. Sửa
 * theo mẫu vòng 72/74/75: div bọc có id cố định quanh thẻ p dòng
 * đếm (giữ nguyên văn thẻ p các vòng trước ghim), hai nút tải
 * bảng aria-describedby trỏ tới đó khi bận; thêm hai span status
 * sr-only luôn mounted nói lý do khóa thử lại loại mẫu (phân
 * biệt tải đầu/thử lại theo còn lỗi hay không) và khóa lưu, nút
 * tương ứng trỏ tới khi bận; rảnh thì bỏ describedby.
 * Label-in-Name khi bận đã đúng sẵn cả bốn nút (chữ hiện và tên
 * truy cập cùng bắt đầu "Đang xử lý…", vòng 51/62) nên chỉ ghim
 * lại, không sửa.
 *
 * Đã rà, đúng sẵn, không sửa: vùng alert/status luôn mounted
 * (vòng 35/46), câu đang tải/thử lại trong dòng đếm (vòng 68),
 * cứu focus khi thử lại thành công và khi tải lại thay bảng
 * (vòng 25/26/51/68), aria-disabled thay disabled gốc giữ focus
 * không rơi body, aria-describedby lỗi tại chỗ của ô điều kiện
 * tải và ô Số lỗi (vòng 7/8).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y; nền chạy trước khi
 * sửa component, trừ test này, không stash): nền 73 file, 556
 * test, 111 FAIL đỏ sẵn; sau sửa 74 file gồm test này, 564 test,
 * đúng cùng tập 111 FAIL theo tên test, +8 test mới xanh, 0 FAIL
 * mới, 0 FAIL hết. Test này đỏ trước sửa 7/8 (1 khóa hồi quy
 * xanh), xanh sau sửa 8/8. Không assertion cũ nào bị chạm (div
 * bọc giữ nguyên văn thẻ p, describedby nút Tải bảng đặt sau
 * className để giữ nguyên chuỗi liền mạch vòng 14 ghim, hai span
 * sr-only mới không đổi chữ nhìn thấy) nên parent không cần cập
 * nhật assertion khi merge. Lần chạy regression đầu sau sửa bị
 * ENOSPC ở /tmp (tmpfs đầy) làm 8 file không thu thập được —
 * chạy lại với TMPDIR ngoài /tmp cho số đo trên, không tính lần
 * lỗi hạ tầng đó là FAIL.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước. Các nút khóa còn
 * thiếu describedby ở component khác trong phạm vi S3 (rà vòng
 * này: HangMucClient, TinNhanClient, DrgGroupForm) để vòng sau,
 * không gộp vào lát này.
 */
const chamDiem = readFileSync(join(process.cwd(), 'src/components/ChamDiemClient.tsx'), 'utf8');

describe('MRQC r76 S3 a11y — ChamDiem bốn nút khóa nghe được lý do', () => {
  it('vùng status dòng đếm có id để làm đích aria-describedby', () => {
    expect(chamDiem).toContain('<div id="mrqc-cham-diem-result-status">');
    // Thẻ p dòng đếm cũ nguyên vẹn trong div bọc (chuỗi ghim vòng 35/68).
    expect(chamDiem).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedFor && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(chamDiem).toContain("'Đang thử lại tải bảng chấm điểm…'");
    expect(chamDiem).toContain("'Đang tải bảng chấm điểm…'");
    expect(chamDiem).toContain("' — đang tải lại, bảng bên dưới là của lần tải trước'");
  });

  it('nút Tải bảng chấm điểm aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(chamDiem).toContain(
      "aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={loading ? 'mrqc-cham-diem-result-status' : undefined} aria-label={loading ? 'Đang xử lý… tải bảng chấm điểm' : undefined}",
    );
    expect(chamDiem).toContain("{loading ? 'Đang xử lý…' : 'Tải bảng chấm điểm'}");
  });

  it('nút Thử lại tải bảng aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(chamDiem).toContain(
      "aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-cham-diem-result-status' : undefined} className={`min-h-[44px] rounded-md border border-red-300",
    );
    expect(chamDiem).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải bảng chấm điểm' : 'Thử lại tải bảng chấm điểm'}",
    );
  });

  it('vùng status lý do khóa thử lại loại mẫu sr-only luôn mounted, phân biệt tải đầu và thử lại', () => {
    expect(chamDiem).toContain('<span id="mrqc-cham-diem-types-status" role="status" className="sr-only">');
    expect(chamDiem).toContain(
      "{typesLoading ? (typesError ? 'Đang thử lại tải danh sách loại mẫu bệnh án, vui lòng chờ…' : 'Đang tải danh sách loại mẫu bệnh án…') : ''}",
    );
    // Không bọc trong điều kiện typesError/typesLoading — luôn mounted như mẫu vòng 70/75.
    expect(chamDiem).not.toMatch(/\{typesError \? \(\s*<span id="mrqc-cham-diem-types-status"/);
    expect(chamDiem).not.toMatch(/\{typesLoading \? \(\s*<span id="mrqc-cham-diem-types-status"/);
  });

  it('nút Thử lại loại mẫu aria-describedby trỏ vùng lý do khóa khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(chamDiem).toContain(
      "aria-busy={typesLoading || undefined} aria-describedby={typesLoading ? 'mrqc-cham-diem-types-status' : undefined} className={`min-h-[44px] rounded-md border border-red-300",
    );
    expect(chamDiem).toContain(
      "aria-label={typesLoading ? 'Đang xử lý… thử lại tải danh sách loại mẫu bệnh án' : 'Thử lại tải danh sách loại mẫu bệnh án'}",
    );
  });

  it('vùng status lý do khóa lưu sr-only luôn mounted, chỉ có chữ khi đang lưu', () => {
    expect(chamDiem).toContain('<span id="mrqc-cham-diem-save-status" role="status" className="sr-only">');
    expect(chamDiem).toContain("{saving ? 'Đang lưu điểm chấm, vui lòng chờ…' : ''}");
    // Không bọc trong điều kiện rows/saving — luôn mounted như mẫu vòng 70/75.
    expect(chamDiem).not.toMatch(/\{rows\.length > 0 \? \(\s*<span id="mrqc-cham-diem-save-status"/);
    expect(chamDiem).not.toMatch(/\{saving \? \(\s*<span id="mrqc-cham-diem-save-status"/);
  });

  it('nút Lưu điểm chấm aria-describedby trỏ vùng lý do khóa khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(chamDiem).toContain(
      "aria-busy={saving || undefined} aria-describedby={saving ? 'mrqc-cham-diem-save-status' : undefined} className={saving ? 'cursor-not-allowed opacity-50' : ''}",
    );
    expect(chamDiem).toContain("aria-label={saving ? 'Đang xử lý… lưu điểm chấm' : undefined}");
    expect(chamDiem).toContain("{saving ? 'Đang xử lý…' : 'Lưu điểm chấm'}");
  });

  it('hồi quy: không disabled gốc làm rơi focus, guard handler, cứu focus và describedby lỗi ô giữ nguyên', () => {
    expect(chamDiem).not.toMatch(/(?<!aria-)disabled=\{/);
    expect(chamDiem).toContain('if (loading) return;');
    expect(chamDiem).toContain('onClick={() => { if (!typesLoading) void loadTypes(true); }}');
    expect(chamDiem).toContain('onClick={() => { if (!loading) void load(requestedFor ?? undefined); }}');
    expect(chamDiem).toContain('if (savingRef.current) return;');
    expect(chamDiem).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(chamDiem).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
    expect(chamDiem).toContain('requestAnimationFrame(() => typesSelectRef.current?.focus());');
    expect(chamDiem).toContain("aria-describedby={loadFieldError === 'bllx' ? 'mrqc-cham-diem-load-error' : undefined}");
    expect(chamDiem).toContain("aria-describedby={invalidQxsKey === String(r.__qxsKey) ? 'mrqc-cham-diem-error' : undefined}");
  });
});
