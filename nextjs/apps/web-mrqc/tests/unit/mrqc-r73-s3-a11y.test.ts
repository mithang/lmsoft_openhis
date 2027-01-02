import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const src = readFileSync(join(root, 'src/components/PatientSearch.tsx'), 'utf8');

/**
 * MRQC vòng 73 S3 a11y — họ PatientSearch (danh sách hồ sơ chờ kiểm
 * soát chất lượng): nút Tìm hồ sơ/Thử lại khóa aria-disabled khi
 * đang tải mà không có aria-describedby lý do khóa như LoginForm/
 * LogoutButton vòng 70. Screen-reader thật BLOCKED trong VM: kiểm
 * chứng bằng neo mã nguồn như các vòng S3 trước, không tuyên bố đã
 * test trình đọc màn hình thật.
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y): nền git archive
 * 0dee7ba0d ra thư mục tạm (không stash) 70 file, 542 test, 109
 * FAIL đỏ sẵn/433 PASS; sau sửa 71 file gồm test này, 545 test,
 * đúng cùng tập 109 FAIL theo tên test, +3 test mới xanh, 0 FAIL
 * mới. Test này đỏ trước sửa 3/3, xanh sau sửa 3/3.
 */
describe('MRQC r73 S3 a11y PatientSearch: aria-describedby lý do khóa khi bận', () => {
  it('gợi ý lý do khóa sr-only luôn mounted, chữ theo đúng trạng thái tải', () => {
    expect(src).toContain('<span id="mrqc-patient-search-lock-hint" className="sr-only">');
    expect(src).toContain('Chưa bấm được vì đang thử lại tải danh sách hồ sơ.');
    expect(src).toContain('Chưa bấm được vì đang tải danh sách hồ sơ.');
    expect(src).toContain(
      'Chưa bấm được vì đang tải lại danh sách hồ sơ; danh sách bên dưới là của lần tìm trước.',
    );
  });

  it('nút Tìm hồ sơ khi bận aria-disabled kèm aria-describedby lý do khóa', () => {
    const submit = src.slice(src.indexOf('type="submit"'), src.indexOf('</AppButton>'));
    expect(submit).toContain('aria-disabled={loading || undefined}');
    expect(submit).toContain(
      "aria-describedby={loading ? 'mrqc-patient-search-lock-hint' : undefined}",
    );
    // Label-in-Name giữ nguyên: chữ hiện và tên truy cập cùng bắt đầu.
    expect(submit).toContain("aria-label={loading ? 'Đang xử lý… tìm hồ sơ' : 'Tìm hồ sơ'}");
  });

  it('nút Thử lại khi bận aria-disabled kèm aria-describedby lý do khóa', () => {
    const retryStart = src.indexOf('ref={loadRetryRef}');
    const retry = src.slice(retryStart, src.indexOf('</button>', retryStart));
    expect(retry).toContain('aria-disabled={loading || undefined}');
    expect(retry).toContain(
      "aria-describedby={loading ? 'mrqc-patient-search-lock-hint' : undefined}",
    );
    expect(retry).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tìm hồ sơ' : 'Thử lại tìm hồ sơ'}",
    );
  });
});
