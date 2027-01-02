import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 85 — S3 tiếp cận (a11y), nền 07ae14b1f, phạm vi
 * DUY NHẤT src/components/HangMucTypes.tsx + test này; không
 * merge/push, không HO71, không đổi endpoint/payload/logic
 * nghiệp vụ, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47 hiệu
 * dụng (DCWriter loại trừ), review 85/100.
 *
 * Khuyết thật: nút "Thử lại tải cây loại mẫu bệnh án" chưa có
 * trạng thái bận/khóa/mô tả lý do như các màn đã chuẩn hóa
 * (StaffByDuty vòng 26/53/72, HangMucClient vòng 62/79):
 * load() xóa lỗi ngay lúc bắt đầu và showError tắt khi đang
 * tải nên nút tháo khỏi DOM suốt lúc thử lại — không nghe
 * được đang chờ gì, không có aria-disabled/aria-busy/
 * aria-describedby, focus phải chuyển tạm sang vùng status
 * (vòng 50) thay vì ở lại nút.
 *
 * Sửa theo mẫu chuẩn: không xóa lỗi lúc bắt đầu thử lại,
 * chỉ xóa khi tải thành công (lỗi lại thì cập nhật chữ tại
 * chỗ), khối lỗi + nút còn mounted suốt lúc tải. Khi bận:
 * chữ hiện + tên truy cập đổi "Đang xử lý… thử lại tải cây
 * loại mẫu bệnh án" (Label-in-Name), aria-disabled/aria-busy,
 * aria-describedby trỏ tới vùng status sẵn có luôn mounted
 * (id mrqc-hang-muc-types-retry-status, sr-only lúc thử lại,
 * câu "Đang thử lại tải cây loại mẫu bệnh án, vui lòng chờ…"),
 * rảnh thì bỏ describedby; không disabled thật nên focus ở
 * lại nút, bấm/Enter lúc bận bị chặn tại retry(). Thử lại
 * thành công nút tháo theo khối lỗi: focus đang ở nút thì
 * chuyển sang vùng status dòng đếm, không rơi body, đã Tab
 * đi nơi khác thì không cướp; lỗi lại focus ở nguyên nút.
 * Tải lần đầu giữ nguyên khối chờ nhìn thấy, không hiện khối
 * lỗi/nút; empty/success giữ nguyên dòng đếm + khung rỗng/
 * chưa ghép + danh sách.
 *
 * Assertion cũ parent cần cập nhật khi merge (mrqc-r50-s3):
 * showError cũ "!loading && (error !== null || !summary)",
 * focus sang status trước khi tải, focus về alert khi lỗi
 * (ref={alertRef}, tabIndex={-1} x2 — alert hết là đích
 * focus), aria-label tĩnh của nút và chuỗi "? 'Đang tải
 * cây…" — tất cả thay bằng cơ chế nút còn mounted ở trên.
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y, nền chứng minh
 * bằng git archive 07ae14b1f ra /tmp, không stash): nền 82
 * file, 613 test, 492 PASS, 121 FAIL đỏ sẵn; sau sửa 83 file
 * gồm test này, 619 test, 494 PASS, 125 FAIL — đúng 4 FAIL
 * mới đều là test mrqc-r50 khóa cơ chế cũ nêu trên (test
 * alert r50 đã đỏ sẵn ở nền, nay đỏ thêm ở assertion
 * ref={alertRef} trong cùng test), 0 FAIL hết. Test này đỏ
 * trước sửa (5 FAIL, 1 PASS hồi quy trạng thái), xanh 6/6
 * sau sửa. Regression liên quan HangMucTypes (hang-muc,
 * dot1629/1860/1940, mrqc-r27/r32/r35/r41/r47-s2): nền 74
 * test 50 PASS 24 FAIL, sau sửa 80 test 56 PASS đúng cùng
 * tập 24 FAIL theo tên test.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/
 * Orca) BLOCKED trong VM — không nhận đã kiểm bằng screen
 * reader, không giả PASS; test chỉ khóa cấu trúc ARIA/tên
 * truy cập/focus trong mã như các vòng trước.
 */
const src = readFileSync(
  join(process.cwd(), 'src/components/HangMucTypes.tsx'),
  'utf8',
);

describe('MRQC r85 S3 a11y — HangMucTypes: nút Thử lại có trạng thái bận/khóa/mô tả lý do', () => {
  it('khi đang thử lại: aria-disabled/aria-busy + describedby tới vùng status, rảnh thì bỏ, không disabled thật', () => {
    expect(src).toContain('aria-disabled={loading || undefined}');
    expect(src).toContain('aria-busy={loading || undefined}');
    expect(src).toContain(
      "aria-describedby={loading ? 'mrqc-hang-muc-types-retry-status' : undefined}",
    );
    expect(src).not.toContain('aria-describedby="mrqc-hang-muc-types-retry-status"');
    expect(src).not.toMatch(/\sdisabled=/);
    // Bấm/Enter lúc bận bị chặn tại chỗ vì aria-disabled không
    // tự khóa thao tác như disabled thật.
    expect(src).toContain('if (!loading) void load();');
    expect(src).toContain("loading ? ' cursor-not-allowed opacity-50' : ''");
  });

  it('Label-in-Name cả hai trạng thái: chữ hiện là tiền tố tên truy cập, đích chạm 44px', () => {
    expect(src).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải cây loại mẫu bệnh án' : 'Thử lại tải cây loại mẫu bệnh án'}",
    );
    expect(src).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
    expect(src).toContain('min-h-[44px] min-w-[44px]');
    expect(src).toContain('onClick={retry}');
  });

  it('đích describedby là vùng status sẵn có luôn mounted, sr-only lúc thử lại kèm câu lý do', () => {
    expect(src).toContain('id="mrqc-hang-muc-types-retry-status"');
    expect(src).toContain('ref={statusRef}');
    expect(src).toContain('role="status"');
    expect(src).toContain('data-testid="hang-muc-count"');
    expect(src).toContain(
      "'Đang thử lại tải cây loại mẫu bệnh án, vui lòng chờ…'",
    );
    // Tải lần đầu vẫn khối chờ nhìn thấy + câu cũ; chỉ lúc thử
    // lại (đang tải mà lỗi cũ còn) vùng status mới sr-only.
    expect(src).toContain('loading && error === null');
    expect(src).toContain("'Đang tải cây loại mẫu bệnh án thật từ hệ thống gốc…'");
    // Không thêm vùng sống mới: status + alert như vòng 50
    // (đếm thẻ JSX thụt lề, trừ lần nhắc trong comment r50).
    expect(src.match(/\n {8}role="status"/g)?.length).toBe(1);
    expect(src.match(/\n {8}role="alert"/g)?.length).toBe(1);
  });

  it('không xóa lỗi lúc bắt đầu thử lại nên nút còn mounted; chỉ xóa khi thành công', () => {
    expect(src).toContain(
      'const showError = error !== null || (!loading && !summary);',
    );
    // setError(null) duy nhất ở nhánh thành công, sau kiểm seq.
    expect(src.match(/setError\(null\)/g)?.length).toBe(1);
    expect(src.indexOf('setError(null);')).toBeGreaterThan(
      src.indexOf('if (seq !== seqRef.current) return;'),
    );
    expect(src.indexOf('setError(null);')).toBeLessThan(
      src.indexOf('setData({ types, templates });'),
    );
  });

  it('focus không rơi body: ở lại nút lúc thử lại/lỗi lại, thành công mới sang dòng đếm', () => {
    expect(src).toContain('const retryRef = useRef<HTMLButtonElement>(null);');
    expect(src).toContain('ref={retryRef}');
    expect(src).toContain('if (document.activeElement === retryRef.current)');
    expect(src).toContain(
      'requestAnimationFrame(() => statusRef.current?.focus());',
    );
    // Hết chuyển focus tạm sang status trước khi tải và hết
    // focus về alert khi lỗi lại (nút còn mounted giữ focus).
    expect(src).not.toContain('focusAfterLoadRef');
    expect(src).not.toContain('alertRef');
    expect(src.split('tabIndex={-1}').length - 1).toBe(1);
  });

  it('hồi quy loading/error/empty/success: endpoint, dòng đếm, khung rỗng/chưa ghép, danh sách giữ nguyên', () => {
    expect(src).toContain("fetch('/api/qc/cay-loai-mau')");
    expect(src).toContain('aria-busy={loading || undefined}');
    expect(src).toContain('Không tải được cây loại mẫu bệnh án');
    expect(src).toContain(
      "`Có ${summary.totalTypes} loại bệnh án, ${summary.totalTemplates} mẫu bệnh án thật.`",
    );
    expect(src).toContain("' Chưa có loại bệnh án nào trong dữ liệu trả về.'");
    expect(src).toContain(
      'Chưa có loại bệnh án nào trong dữ liệu trả về.\n            </p>',
    );
    expect(src).toContain('mẫu không ghép được vào loại nào');
    expect(src).toContain('Xem cây loại mẫu bệnh án đầy đủ');
    expect(src).toContain('href="/cay-loai-mau-benh-an"');
    expect(src).toContain("'(không rõ tên loại bệnh án)'");
    expect(src).toContain("'(không rõ mã loại)'");
    expect(src).toContain(
      'uniqueRowKey(trimmedCode(t.id) || trimmedCode(t.code), i)',
    );
    expect(src).toContain('summary && !loading && !error');
  });
});
