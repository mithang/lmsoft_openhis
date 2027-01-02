import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 74 — S3 tiếp cận (a11y), nền 9962b7ea7, phạm vi duy
 * nhất DonXinClient + test này; không chạm Shell.tsx/globals.css/
 * lib/component của S2, không đổi endpoint/payload/logic tải/phê
 * duyệt, chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3.
 * Ma trận 47/47 hiệu dụng (DCWriter loại trừ), review 74/100.
 *
 * Khiếm khuyết thật còn sót (rà vùng sống luôn mounted, focus
 * không rơi body, Label-in-Name khi bận, aria-describedby lý do
 * khóa, aria-busy/disabled): hai nút "Thử lại" của DonXinClient
 * (tải danh sách đơn xin, tải chi tiết hạng mục kiểm soát) khóa
 * bằng aria-disabled + aria-busy khi đang thử lại nhưng không có
 * aria-describedby lý do khóa — cùng lớp khiếm khuyết đã sửa ở
 * PatientSearch vòng 73, StaffByDuty vòng 72, LoginForm/
 * LogoutButton vòng 70; nút Phê duyệt cùng file đã có describedby
 * từ vòng 60. Câu lý do đã sẵn trong vùng status luôn mounted
 * (vòng 67: "Đang thử lại tải danh sách đơn xin…" / "Đang thử
 * lại tải chi tiết hạng mục kiểm soát…") nhưng hai vùng status
 * đó chưa có id nên nút khóa không trỏ tới được: trình đọc màn
 * hình chỉ nghe "Đang xử lý… thử lại…, mờ" mà không biết vì sao
 * nút khóa. Sửa theo mẫu vòng 72: div bọc có id cố định quanh
 * thẻ p status (giữ nguyên văn chuỗi thẻ p các vòng trước ghim),
 * nút bị khóa aria-describedby trỏ tới đó khi bận, rảnh thì bỏ
 * describedby.
 *
 * Đã rà, đúng sẵn, không sửa: vùng alert/status luôn mounted
 * (vòng 42), câu đang thử lại trong status (vòng 67), cứu focus
 * khi thử lại thành công (vòng 26), Label-in-Name hai nút Thử
 * lại khi bận (vòng 60), aria-disabled thay disabled gốc giữ
 * focus, nút Phê duyệt đã có describedby lý do khóa (vòng 60).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y; nền dựng bằng
 * git show 9962b7ea7 DonXinClient chép đè + test này để ngoài
 * lúc đo nền, không stash): nền 71 file, 545 test, 110 FAIL đỏ
 * sẵn; sau sửa 72 file gồm test này, 550 test, đúng cùng tập
 * 110 FAIL theo tên test, +5 test mới xanh, 0 FAIL mới, 0 FAIL
 * hết. Test này đỏ trước sửa 4/5 (1 khóa hồi quy xanh), xanh
 * sau sửa 5/5. Không assertion cũ nào bị chạm (div bọc giữ
 * nguyên văn thẻ p, describedby thêm sau aria-busy) nên parent
 * không cần cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước. Các nút khóa còn
 * thiếu describedby ở component khác trong phạm vi S3 (rà vòng
 * này: SysConfigClient nút Truy vấn/Thử lại/Lưu cấu hình) để
 * vòng sau, không gộp vào lát này.
 */
const donXin = readFileSync(join(process.cwd(), 'src/components/DonXinClient.tsx'), 'utf8');

describe('MRQC r74 S3 a11y — DonXin hai nút Thử lại bị khóa nghe được lý do', () => {
  it('vùng status chi tiết hạng mục có id để làm đích aria-describedby', () => {
    expect(donXin).toContain('<div id="mrqc-don-xin-item-details-status">');
    // Thẻ p status cũ nguyên vẹn trong div bọc (chuỗi ghim vòng 42/67).
    expect(donXin).toContain(
      "<p className={itemDetailsLoading && itemDetails === null && !itemDetailsError ? 'mt-1' : 'sr-only'} role=\"status\">",
    );
    expect(donXin).toContain("'Đang thử lại tải chi tiết hạng mục kiểm soát…'");
  });

  it('nút Thử lại chi tiết hạng mục aria-describedby trỏ vùng status khi bận, rảnh thì bỏ', () => {
    const start = donXin.indexOf('ref={itemDetailsRetryRef}');
    const button = donXin.slice(start, donXin.indexOf('</button>', start));
    expect(button).toContain('aria-disabled={itemDetailsLoading || undefined}');
    expect(button).toContain('aria-busy={itemDetailsLoading || undefined}');
    expect(button).toContain(
      "aria-describedby={itemDetailsLoading ? 'mrqc-don-xin-item-details-status' : undefined}",
    );
    // Label-in-Name giữ nguyên: chữ hiện và tên truy cập cùng bắt đầu.
    expect(button).toContain(
      "aria-label={itemDetailsLoading ? 'Đang xử lý… thử lại tải chi tiết hạng mục kiểm soát' : 'Thử lại tải chi tiết hạng mục kiểm soát'}",
    );
  });

  it('vùng status dòng đếm đơn xin có id để làm đích aria-describedby', () => {
    expect(donXin).toContain('<div id="mrqc-don-xin-result-status">');
    // Thẻ p dòng đếm cũ nguyên vẹn trong div bọc (chuỗi ghim vòng 42/67).
    expect(donXin).toContain('ref={resultCountRef} tabIndex={-1}');
    expect(donXin).toContain("'Đang thử lại tải danh sách đơn xin…'");
  });

  it('nút Thử lại danh sách đơn xin aria-describedby trỏ vùng status khi bận, rảnh thì bỏ', () => {
    const start = donXin.indexOf('ref={loadRetryRef}');
    const button = donXin.slice(start, donXin.indexOf('</button>', start));
    expect(button).toContain('aria-disabled={loading || undefined}');
    expect(button).toContain('aria-busy={loading || undefined}');
    expect(button).toContain(
      "aria-describedby={loading ? 'mrqc-don-xin-result-status' : undefined}",
    );
    expect(button).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách đơn xin' : 'Thử lại tải danh sách đơn xin'}",
    );
  });

  it('hồi quy: không disabled gốc làm rơi focus, guard handler và cứu focus giữ nguyên', () => {
    expect(donXin).not.toMatch(/\sdisabled=[{"]/);
    expect(donXin).toContain('onClick={() => { if (!itemDetailsLoading) void loadItemDetails(); }}');
    expect(donXin).toContain('onClick={() => { if (!loading) void load(requestedStatus); }}');
    expect(donXin).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(donXin).toContain('if (document.activeElement === itemDetailsRetryRef.current)');
    // Nút Phê duyệt vẫn có describedby lý do khóa riêng (vòng 60).
    expect(donXin).toContain('aria-describedby="mrqc-don-xin-approve-hint"');
  });
});
