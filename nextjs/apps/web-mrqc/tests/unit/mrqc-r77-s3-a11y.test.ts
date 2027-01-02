import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 77 — S3 tiếp cận (a11y), nền d26d66ee8, phạm vi duy
 * nhất TinNhanClient (I–Z, disjoint S2) + test này; không chạm
 * Shell.tsx/globals.css/lib/docs, không đổi endpoint/payload/
 * logic tải/gửi, chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu,
 * mẫu 3. Ma trận 47/47 hiệu dụng (DCWriter loại trừ), review
 * 77/100.
 *
 * Khiếm khuyết thật còn sót (residual vòng 76 nêu đích danh
 * TinNhanClient): cả bốn nút khóa của TinNhanClient — Thử lại
 * tải danh sách bác sĩ khi đang tải lại, Gửi tin kiểm soát chất
 * lượng khi đang gửi, Thử lại tải tin chờ xử lý và Thử lại tải
 * tin đã gửi khi đang tải lại hai danh sách — khóa bằng
 * aria-disabled + aria-busy nhưng không có aria-describedby lý
 * do khóa, cùng lớp đã sửa ở ChamDiemClient vòng 76,
 * SysConfigClient vòng 75, DonXinClient vòng 74, PatientSearch
 * vòng 73, StaffByDuty vòng 72, LoginForm/LogoutButton vòng 70.
 * Câu lý do đã sẵn trong vùng sống luôn mounted cho ba nút Thử
 * lại ("Đang tải danh sách bác sĩ…" dưới ô chọn vòng 29, hai
 * span sr-only "Đang thử lại tải tin…" vòng 29/39) nhưng các
 * vùng đó chưa có id nên nút không trỏ tới được; nút Gửi thì
 * chưa có vùng nào nói lý do khóa (thông báo đã gửi bị xóa khi
 * bắt đầu gửi, lỗi cũng xóa): trình đọc màn hình chỉ nghe tên
 * nút đổi + "mờ" mà không biết vì sao bấm không phản hồi. Rà
 * toàn bộ component I–Z vòng này: bốn nút này là nút khóa duy
 * nhất còn thiếu describedby (LoginForm/LogoutButton vòng 70,
 * ManageBrowse/SsoAdminGrids vòng 71, StaffByDuty vòng 72,
 * PatientSearch vòng 73, SysConfigClient vòng 75, OrgSwitchList
 * vòng 70, ToanVanHoSo đã có). Sửa theo mẫu vòng 72/75/76: gắn
 * id cố định cho ba vùng status sẵn có — div bọc quanh thẻ p
 * status bác sĩ, id trực tiếp trên hai span sr-only (giữ nguyên văn thuộc
 * tính/chữ các vòng trước ghim), thêm một span status sr-only
 * luôn mounted nói lý do khóa gửi, bốn nút aria-describedby
 * trỏ tới vùng tương ứng khi bận, rảnh thì bỏ describedby;
 * describedby đặt sau aria-busy (nút Gửi: sau className) để
 * giữ nguyên chuỗi liền mạch vòng 14/62 ghim. Label-in-Name khi bận đã đúng sẵn cả bốn nút
 * (chữ hiện và tên truy cập cùng bắt đầu "Đang xử lý…", vòng
 * 45/62) nên chỉ ghim lại, không sửa.
 *
 * Đã rà, đúng sẵn, không sửa: vùng alert/status luôn mounted
 * (vòng 29/31/39), cứu focus khi thử lại thành công (vòng
 * 25/26), aria-disabled thay disabled gốc giữ focus không rơi
 * body, aria-describedby lỗi tại chỗ của các ô nhập (vòng
 * 7/29/30).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y; nền chạy trước khi
 * sửa component, không stash): nền 74 file, 564 test, 112 FAIL
 * đỏ sẵn; sau sửa 75 file gồm test này, 572 test, đúng cùng tập
 * 112 FAIL theo tên test, +8 test mới xanh, 0 FAIL mới, 0 FAIL
 * hết. Test này đỏ trước sửa 7/8 (1 khóa hồi quy xanh), xanh
 * sau sửa 8/8. Không assertion cũ nào bị chạm (div bọc giữ
 * nguyên văn thẻ p ghim vòng 29, id trên hai span sr-only giữ
 * nguyên văn phần role/className/chữ, describedby thêm sau
 * aria-busy/className giữ chuỗi ghim vòng 14/62, span sr-only
 * mới không đổi chữ nhìn thấy) nên
 * parent không cần cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước. Các nút khóa còn
 * thiếu describedby ở component ngoài phạm vi I–Z vòng này
 * (HangMucClient, DrgGroupForm — residual vòng 76) để lát của
 * S2/vòng sau, không gộp vào lát này.
 */
const tinNhan = readFileSync(join(process.cwd(), 'src/components/TinNhanClient.tsx'), 'utf8');

describe('MRQC r77 S3 a11y — TinNhan bốn nút khóa nghe được lý do', () => {
  it('vùng status danh sách bác sĩ có id để làm đích aria-describedby', () => {
    expect(tinNhan).toContain('<div id="mrqc-tin-nhan-doctors-status"><p role="status" className={doctorsLoading ?');
    // Câu lý do khóa sẵn có nguyên vẹn (chuỗi ghim vòng 29).
    expect(tinNhan).toContain("{doctorsLoading ? 'Đang tải danh sách bác sĩ…' : doctorsLoaded ? 'Đã tải danh sách bác sĩ' : ''}");
    // Không bọc trong điều kiện doctorsLoading — luôn mounted như mẫu vòng 29.
    expect(tinNhan).not.toMatch(/\{doctorsLoading \? \(\s*<div id="mrqc-tin-nhan-doctors-status"/);
  });

  it('nút Thử lại danh sách bác sĩ aria-describedby trỏ vùng status khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(tinNhan).toContain(
      "aria-disabled={doctorsLoading || undefined} aria-busy={doctorsLoading || undefined} aria-describedby={doctorsLoading ? 'mrqc-tin-nhan-doctors-status' : undefined} className={`min-h-[44px]",
    );
    expect(tinNhan).toContain(
      "aria-label={doctorsLoading ? 'Đang xử lý… thử lại tải danh sách bác sĩ' : 'Thử lại tải danh sách bác sĩ'}",
    );
  });

  it('vùng status lý do khóa gửi sr-only luôn mounted, chỉ có chữ khi đang gửi', () => {
    expect(tinNhan).toContain('<span id="mrqc-tin-nhan-send-status" role="status" className="sr-only">');
    expect(tinNhan).toContain("{sending ? 'Đang gửi tin kiểm soát chất lượng, vui lòng chờ…' : ''}");
    // Không bọc trong điều kiện sending — luôn mounted như mẫu vòng 70/75/76.
    expect(tinNhan).not.toMatch(/\{sending \? \(\s*<span id="mrqc-tin-nhan-send-status"/);
  });

  it('nút Gửi tin aria-describedby trỏ vùng lý do khóa khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(tinNhan).toContain(
      "aria-disabled={sending || undefined} aria-busy={sending || undefined} className={sending ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={sending ? 'mrqc-tin-nhan-send-status' : undefined}",
    );
    expect(tinNhan).toContain(
      "aria-label={sending ? 'Đang xử lý… gửi tin kiểm soát chất lượng' : 'Gửi tin kiểm soát chất lượng'}",
    );
    expect(tinNhan).toContain("{sending ? 'Đang xử lý…' : 'Gửi tin kiểm soát chất lượng'}");
  });

  it('vùng status lý do khóa thử lại tin chờ xử lý có id để làm đích aria-describedby', () => {
    expect(tinNhan).toContain(
      '<span id="mrqc-tin-nhan-dcl-retry-status" role="status" className="sr-only">{dclError && loadingLists ? \'Đang thử lại tải tin chờ xử lý…\' : \'\'}</span>',
    );
  });

  it('nút Thử lại tin chờ xử lý aria-describedby trỏ vùng lý do khóa khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(tinNhan).toContain(
      "aria-disabled={loadingLists || undefined} aria-busy={loadingLists || undefined} aria-describedby={loadingLists ? 'mrqc-tin-nhan-dcl-retry-status' : undefined} className={`min-h-[44px]",
    );
    expect(tinNhan).toContain(
      "aria-label={loadingLists ? 'Đang xử lý… thử lại tải tin chờ xử lý' : 'Thử lại tải tin chờ xử lý'}",
    );
  });

  it('vùng status lý do khóa thử lại tin đã gửi có id, nút Thử lại trỏ tới khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(tinNhan).toContain(
      '<span id="mrqc-tin-nhan-sent-retry-status" role="status" className="sr-only">{sentError && loadingLists ? \'Đang thử lại tải tin đã gửi…\' : \'\'}</span>',
    );
    expect(tinNhan).toContain(
      "aria-disabled={loadingLists || undefined} aria-busy={loadingLists || undefined} aria-describedby={loadingLists ? 'mrqc-tin-nhan-sent-retry-status' : undefined} className={`min-h-[44px]",
    );
    expect(tinNhan).toContain(
      "aria-label={loadingLists ? 'Đang xử lý… thử lại tải tin đã gửi' : 'Thử lại tải tin đã gửi'}",
    );
  });

  it('hồi quy: không disabled gốc làm rơi focus, guard handler, cứu focus và describedby lỗi ô giữ nguyên', () => {
    expect(tinNhan).not.toMatch(/(?<!aria-)disabled=\{/);
    expect(tinNhan).toContain('if (sendingRef.current) return;');
    expect(tinNhan).toContain('onClick={() => { if (!doctorsLoading) void loadDoctors(true); }}');
    expect(tinNhan).toContain('onClick={() => { if (!loadingLists) void loadSent(requestedStatus); }}');
    expect(tinNhan).toContain('if (fromRetry) requestAnimationFrame(() => doctorsSelectRef.current?.focus());');
    expect(tinNhan).toContain('if (document.activeElement === dclRetryRef.current)');
    expect(tinNhan).toContain('if (document.activeElement === sentRetryRef.current)');
    expect(tinNhan).toContain('aria-describedby={zyysghDescribedBy}');
    expect(tinNhan).toContain("aria-describedby={fieldError === f.name ? 'mrqc-tin-nhan-error' : undefined}");
  });
});
