import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 78 — S3 tiếp cận (a11y), nền beb13a505, phạm vi duy
 * nhất UsersClient (src/app/nguoi-dung) + test này; không chạm
 * ChamDiem/HangMuc/TinNhan (S2), Shell.tsx/globals.css/docs,
 * không đổi endpoint/payload/điều kiện lọc/phân trang, tiếng
 * Việt đủ dấu, mẫu 3. Ma trận 47/47 hiệu dụng (DCWriter loại
 * trừ), review 78/100.
 *
 * Khiếm khuyết thật còn sót: tải danh sách khoa cho ô chọn Khoa
 * là luồng bất đồng bộ duy nhất trong phạm vi S3 vòng này không
 * có trạng thái bận nào — không deptLoading, ô chọn Khoa không
 * aria-busy/aria-describedby, nút "Tải lại danh sách khoa"
 * không aria-disabled/aria-busy/aria-describedby và chữ hiện
 * không đổi khi bận, loadDeptOptions xóa deptError ngay lúc bắt
 * đầu nên nút đang focus bị tháo khỏi DOM (vòng 38 chỉ cứu focus
 * về ô chọn Khoa), và không vùng sống nào thông báo đang tải/
 * tải lại hay đã tải xong bao nhiêu khoa: người dùng trình đọc
 * màn hình bấm thử lại chỉ nghe focus nhảy về ô chọn Khoa rồi
 * im lặng, không biết danh sách khoa đã đủ chưa hay vẫn đang
 * tải, dễ lọc theo danh sách khoa chưa tải xong/tải thiếu mà
 * tưởng tổ chức chỉ có chừng đó khoa. Các luồng anh em trong
 * cùng phạm vi (DonXin/SysConfig/PatientSearch/StaffByDuty/
 * ManageBrowse/SsoAdmin/UserSelector) đều đã có khóa bận +
 * describedby lý do khóa + vùng status luôn mounted (vòng
 * 70–77).
 *
 * Sửa theo mẫu vòng 70–77: thêm deptLoading (ban đầu true cho
 * lần tải đầu), không xóa deptError lúc bắt đầu tải lại để khối
 * lỗi + nút Thử lại còn mounted suốt lúc thử lại (chỉ xóa khi
 * tải thành công, lỗi lại thì cập nhật chữ tại chỗ trong vùng
 * alert luôn mounted vòng 38), finally chỉ tắt deptLoading khi
 * seq còn hiện hành (race guard vòng 19 giữ nguyên). Vùng
 * status sr-only luôn mounted id mrqc-nguoi-dung-dept-status
 * nói đang tải/đang tải lại/đã tải bao nhiêu khoa, trống khi
 * có lỗi (vùng alert đã nói). Nút Thử lại khóa aria-disabled +
 * aria-busy + aria-describedby tới vùng status khi bận, chữ
 * hiện và tên truy cập cùng bắt đầu "Đang xử lý…" khi bận
 * (Label-in-Name), guard handler chặn bấm chồng, vẫn đưa focus
 * về ô chọn Khoa trước khi tải vì nút bị tháo khi tải thành
 * công xóa lỗi (focus không rơi về body, vòng 38). Ô chọn Khoa
 * aria-busy + aria-describedby tới cùng vùng status khi đang
 * tải danh sách khoa.
 *
 * Đã rà, đúng sẵn, không sửa: vùng alert/status luôn mounted
 * (vòng 38/54/69), cứu focus bảng/phân trang và thử lại danh
 * sách chính (vòng 54/69), aria-describedby lý do khóa phân
 * trang (vòng 69) và nút Tìm kiếm (vòng 69), Label-in-Name nút
 * sắp xếp/liên kết dòng (vòng 38).
 *
 * Đo regression họ S3 (tests/unit/mrqc-r*-s3-a11y.test.ts, nền
 * git archive HEAD beb13a505 ra thư mục riêng, không stash):
 * nền 75 file, 572 test, 114 FAIL đỏ sẵn; sau sửa 76 file gồm
 * test này, 578 test, đúng cùng tập 114 FAIL theo tên test,
 * +6 test mới xanh, 0 FAIL mới, 0 FAIL hết. Test này đỏ trước
 * sửa 5/6 (1 khóa hồi quy xanh), xanh sau sửa 6/6. Không assertion cũ nào bị chạm: chuỗi ghim vòng 38/54/69
 * (vùng alert lỗi khoa, data-testid, deptSelectRef focus, void
 * loadDeptOptions, aria-label nút Tìm kiếm) giữ nguyên văn nên
 * parent không cần cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước.
 */
const users = readFileSync(
  join(process.cwd(), 'src/app/nguoi-dung/UsersClient.tsx'),
  'utf8',
);

describe('MRQC r78 S3 a11y — tải danh sách khoa có trạng thái bận nghe được', () => {
  it('deptLoading ban đầu true, bật khi bắt đầu tải, tắt ở finally chỉ khi seq còn hiện hành', () => {
    expect(users).toContain('const [deptLoading, setDeptLoading] = useState(true);');
    expect(users).toContain('setDeptLoading(true);');
    expect(users).toContain('if (seq === deptSeqRef.current) setDeptLoading(false);');
  });

  it('không xóa deptError lúc bắt đầu tải lại; chỉ xóa khi tải thành công', () => {
    const loadStart = users.indexOf('const loadDeptOptions');
    const success = users.indexOf('setDeptOptions(buildDepartmentOptions(collected));', loadStart);
    const clearError = users.indexOf('setDeptError(null);', loadStart);
    expect(loadStart).toBeGreaterThan(-1);
    expect(success).toBeGreaterThan(loadStart);
    // setDeptError(null) đầu tiên trong loadDeptOptions nằm sau
    // khi đã gom xong khoa (nhánh thành công), không ở đầu hàm.
    expect(clearError).toBeGreaterThan(success);
  });

  it('vùng status danh sách khoa sr-only luôn mounted, nói đang tải/tải lại/đã tải bao nhiêu khoa', () => {
    expect(users).toContain(
      '<span id="mrqc-nguoi-dung-dept-status" role="status" className="sr-only">',
    );
    expect(users).toContain(
      "{deptLoading\n          ? deptError\n            ? 'Đang tải lại danh sách khoa…'\n            : 'Đang tải danh sách khoa…'",
    );
    expect(users).toContain('`Đã tải danh sách khoa: ${deptOptions.length} khoa.`');
    // Không bọc trong điều kiện deptLoading — luôn mounted.
    expect(users).not.toMatch(/\{deptLoading \? \(\s*<span id="mrqc-nguoi-dung-dept-status"/);
  });

  it('nút Tải lại danh sách khoa khóa bận + describedby lý do khóa, Label-in-Name khi bận', () => {
    expect(users).toContain(
      "aria-label={deptLoading ? 'Đang xử lý… tải lại danh sách khoa' : 'Tải lại danh sách khoa'}",
    );
    expect(users).toContain('aria-disabled={deptLoading || undefined}');
    expect(users).toContain('aria-busy={deptLoading || undefined}');
    expect(users).toContain(
      "aria-describedby={deptLoading ? 'mrqc-nguoi-dung-dept-status' : undefined}",
    );
    expect(users).toContain("{deptLoading ? 'Đang xử lý…' : 'Tải lại danh sách khoa'}");
    expect(users).toContain('if (deptLoading) return;');
    // Không disabled gốc làm rơi focus.
    expect(users).not.toMatch(/(?<!aria-)disabled=\{/);
  });

  it('ô chọn Khoa aria-busy + aria-describedby tới vùng status khi đang tải danh sách khoa', () => {
    const selectStart = users.indexOf('data-testid="nguoi-dung-dept"');
    const selectBlock = users.slice(selectStart, selectStart + 900);
    expect(selectBlock).toContain('aria-busy={deptLoading || undefined}');
    expect(selectBlock).toContain(
      "aria-describedby={deptLoading ? 'mrqc-nguoi-dung-dept-status' : undefined}",
    );
  });

  it('hồi quy: cứu focus vòng 38, vùng alert lỗi khoa và nút Tìm kiếm giữ nguyên văn', () => {
    expect(users).toContain('const deptSelectRef = useRef<HTMLSelectElement>(null);');
    expect(users).toContain('deptSelectRef.current?.focus();');
    expect(users).toContain('void loadDeptOptions();');
    expect(users).toContain(
      "className={deptError ? 'mb-2 break-words text-sm text-red-700' : 'sr-only'}",
    );
    expect(users).toContain('role="alert" data-testid="nguoi-dung-dept-error"');
    expect(users).toContain('data-testid="nguoi-dung-dept-retry"');
    expect(users).toContain('aria-label="Tìm kiếm người dùng"');
  });
});
