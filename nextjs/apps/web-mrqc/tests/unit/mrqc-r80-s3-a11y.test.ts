import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 80 — S3 tiếp cận (a11y), nền cfe136c6f, phạm vi duy
 * nhất DrgGroupForm + test này; không chạm Shell.tsx/
 * globals.css/docs/lib, không đổi endpoint/payload/logic tra cứu,
 * chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận
 * 47/47 hiệu dụng (DCWriter loại trừ), review 80/100.
 *
 * Đã rà trước các component ít bị S2 chạm theo chỉ định:
 * NoticeTabs (vùng status luôn mounted vòng 45, cứu focus khi
 * chuyển tab vòng 57), NoticeGroups (chỉ bọc ManageBrowse),
 * UnreadNoticeBadge (vùng sống luôn mounted vòng 52, chữ lỗi +
 * aria-live sau tải đầu vòng 57), BlockedPanel (alert tĩnh,
 * landmark có tên), LogoutButton/LoginForm (status/alert luôn
 * mounted, aria-describedby lý do khóa vòng 70) — không còn
 * khiếm khuyết thật thuộc các lớp rà vòng này. Khiếm khuyết thật
 * còn sót là residual ghi sẵn cuối vòng 79: hai nút khóa của
 * DrgGroupForm — "Nhóm DRG" một hồ sơ và "Chạy nhóm hàng loạt"
 * khi đang gọi bộ xử lý — khóa bằng aria-disabled + aria-busy
 * nhưng không có aria-describedby lý do khóa, cùng lớp đã sửa ở
 * DonXinClient vòng 74, SysConfigClient vòng 75, ChamDiemClient
 * vòng 76, TinNhanClient vòng 77, HangMucClient vòng 79. Câu lý
 * do đã sẵn trong hai vùng status luôn mounted (vòng 36: "Đang
 * gọi bộ xử lý DRG…") nhưng hai vùng chưa có id nên nút không
 * trỏ tới được: trình đọc màn hình chỉ nghe tên nút đổi thành
 * "Đang nhóm…" + trạng thái mờ mà không biết vì sao bấm/Enter
 * không phản hồi. Sửa theo mẫu vòng 77/79: div bọc có id cố
 * định quanh từng thẻ p status (giữ nguyên văn thẻ p các vòng
 * trước ghim, không thêm vùng sống mới — số role="status" và số
 * lần xuất hiện câu đang gọi giữ nguyên), nút tương ứng
 * aria-describedby trỏ tới đó chỉ khi đang tải, rảnh thì bỏ.
 * Label-in-Name khi bận đã đúng sẵn cả hai nút (vòng 36) nên chỉ
 * ghim lại. Vùng dòng chạm: nút một hồ sơ + div bọc status một
 * hồ sơ, nút hàng loạt + div bọc status hàng loạt — nếu S2 cùng
 * sửa DrgGroupForm thì đây là bốn điểm chèn thuộc S3.
 *
 * Đã rà, đúng sẵn, không sửa: ba vùng status/alert luôn mounted
 * mỗi luồng (vòng 36), placeholder "01000" nằm trong aria-label
 * (vòng 64), gửi trống chuyển focus về ô số hồ sơ (vòng 36),
 * chạy lại hàng loạt cứu focus khỏi vùng bảng cũ (vòng 64),
 * aria-disabled thay disabled gốc giữ focus không rơi body.
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y, chạy tại nền
 * cfe136c6f trước sửa rồi chạy lại sau sửa, không stash): nền
 * 77 file, 588 test, 467 PASS, 121 FAIL đỏ sẵn; sau sửa 78 file
 * gồm test này, 593 test, 472 PASS, đúng cùng tập 121 FAIL theo
 * tên test (diff tập FAIL rỗng), +5 test mới xanh, 0 FAIL mới,
 * 0 FAIL hết. Test này đỏ trước sửa 4/5 (1 khóa hồi quy xanh),
 * xanh sau sửa 5/5. Không assertion cũ nào bị chạm (div bọc giữ
 * nguyên văn hai thẻ p, describedby đặt sau aria-label) nên
 * parent không cần cập nhật assertion khi merge. JSX kiểm bằng
 * TypeScript transpileModule: 0 diagnostics.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước.
 */
const drg = readFileSync(join(process.cwd(), 'src/components/DrgGroupForm.tsx'), 'utf8');

describe('MRQC r80 S3 a11y — hai nút khóa DRG nghe được lý do', () => {
  it('vùng status một hồ sơ có id để làm đích aria-describedby, thẻ p cũ nguyên vẹn', () => {
    expect(drg).toContain('<div id="mrqc-drg-single-status">');
    expect(drg).toContain(
      "<p className={phase === 'loading' ? 'mt-4 text-sm text-slate-600' : 'sr-only'} role=\"status\">",
    );
    // Câu lý do khóa dùng lại nguyên văn vùng status vòng 36,
    // không thêm bản sao (vòng 36 ghim đúng 2 lần xuất hiện).
    expect(drg.match(/'Đang gọi bộ xử lý DRG…'/g)).toHaveLength(2);
  });

  it('nút Nhóm DRG một hồ sơ aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(drg).toContain(
      "aria-label={phase === 'loading' ? 'Đang nhóm… DRG một hồ sơ' : undefined}\n            aria-describedby={phase === 'loading' ? 'mrqc-drg-single-status' : undefined}",
    );
    expect(drg).toContain("{phase === 'loading' ? 'Đang nhóm…' : 'Nhóm DRG'}");
    expect(drg).not.toContain('aria-describedby="mrqc-drg-single-status"');
  });

  it('vùng status hàng loạt có id để làm đích aria-describedby, thẻ p cũ nguyên vẹn', () => {
    expect(drg).toContain('<div id="mrqc-drg-batch-status">');
    expect(drg).toContain('ref={batchStatusRef}');
    expect(drg).toContain('tabIndex={-1}');
  });

  it('nút Chạy nhóm hàng loạt aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(drg).toContain(
      "aria-label={batchPhase === 'loading' ? 'Đang nhóm… DRG hàng loạt (2 hồ sơ mẫu kiểm chứng)' : undefined}\n          aria-describedby={batchPhase === 'loading' ? 'mrqc-drg-batch-status' : undefined}",
    );
    expect(drg).toContain(
      "{batchPhase === 'loading' ? 'Đang nhóm…' : 'Chạy nhóm hàng loạt (2 hồ sơ mẫu kiểm chứng)'}",
    );
    expect(drg).not.toContain('aria-describedby="mrqc-drg-batch-status"');
  });

  it('khóa hồi quy: không thêm vùng sống mới, aria-disabled giữ focus, không disabled gốc', () => {
    // Vòng 64 ghim đúng 3 role="status" — div bọc id không mang
    // role nên số vùng sống không đổi, chữ điền vào vùng đã có.
    expect(drg.match(/role="status"/g)?.length).toBe(3);
    expect(drg).toContain("aria-disabled={phase === 'loading' || undefined}");
    expect(drg).toContain("aria-disabled={batchPhase === 'loading' || undefined}");
    expect(drg).not.toContain("disabled={phase === 'loading'}");
    expect(drg).not.toContain("disabled={batchPhase === 'loading'}");
  });
});
