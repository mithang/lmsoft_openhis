import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 52 — S3 tiếp cận (a11y), nền V2.2 2f4286faf, phạm vi
 * DUY NHẤT src/components/ + test này. Không HO71, không secret
 * dạng thật, không đổi endpoint/payload/logic nghiệp vụ, chữ
 * đang hiện giữ nguyên (chỉ thêm chữ khi trước đây trống).
 * Ưu tiên component vòng 46–51 chưa chạm: UnreadNoticeBadge
 * (S3 gần nhất vòng 1, S2 vòng 36), BlockedPanel (vòng 35),
 * Shell (vòng 49 chỉ chạm vùng status menu cố định).
 *
 * Khuyết thật còn sót:
 * (1) UnreadNoticeBadge: số tin chưa đọc tải lại khi cửa sổ
 *     được focus/tab hiện lại, nhưng badge tháo hẳn khỏi DOM
 *     khi đang tải/lỗi (count === null) và mount lại kèm chữ —
 *     vùng sống mount kèm nội dung không được thông báo tin
 *     cậy, số đổi 3 → 5 trong lúc focus ở nơi khác thì trình
 *     đọc màn hình im lặng (WCAG 4.1.3 status messages). Sửa:
 *     span sr-only luôn mounted mang aria-live="polite" +
 *     aria-atomic, trống khi chưa có số; viên thuốc nhìn thấy
 *     chỉ hiện khi có số như cũ, tên truy cập nút nhóm vẫn
 *     chứa "n tin chưa đọc" khi có số.
 * (2) Shell: nút nhóm menu khai popup kiểu menu
 *     (aria-haspopup="true" nghĩa là menu) trong khi danh mục
 *     thả xuống chỉ là danh sách liên kết điều hướng thường,
 *     không role menu/menuitem, không phím mũi tên — trình đọc
 *     màn hình hứa hẹn mẫu menu rồi người dùng không điều
 *     hướng được như menu. Mẫu đúng cho điều hướng thả xuống
 *     (APG disclosure navigation): nút aria-expanded +
 *     aria-controls tới danh sách liên kết, không khai popup.
 *     Bỏ thuộc tính đó, giữ nguyên mở/đóng/Escape/trả focus.
 * (3) BlockedPanel: title rỗng/toàn khoảng trắng cho section
 *     aria-label trắng (landmark không tên) và AppAlert hiện
 *     dòng tiêu đề trống — endpoint/unlock đã có fallback từ
 *     vòng 35 nhưng title thì chưa. Dùng nhãn thay thế tiếng
 *     Việt có dấu cho cả aria-label lẫn tiêu đề nhìn thấy,
 *     title có chữ giữ nguyên văn.
 *
 * Kiểm còn lại trong phạm vi: NoticeGroups/NoticeTabs/
 * OrgSwitchList vùng sống đã luôn mounted, tab mẫu ARIA đầy
 * đủ, nút chuyển cơ sở Label-in-Name khi bận — khóa hồi quy
 * bên dưới, không sửa thêm.
 *
 * Assertion cũ parent cần cập nhật khi merge:
 * - mrqc-r2-s2-shell-mau3 khóa 'aria-haspopup' trong Shell —
 *   nay cố ý bỏ (mẫu disclosure navigation, xem (2)); giữ
 *   aria-expanded/Escape.
 * - mrqc-r1-s3-a11y + mrqc-r31-s3-a11y khóa nguyên văn
 *   '<span className="sr-only">{count} tin chưa đọc</span>' —
 *   nay span sr-only luôn mounted có aria-live/aria-atomic và
 *   chữ điều kiện theo count null (xem (1)).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/vùng sống trong mã.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const badge = read('src/components/UnreadNoticeBadge.tsx');
const shell = read('src/components/Shell.tsx');
const blocked = read('src/components/BlockedPanel.tsx');
const noticeTabs = read('src/components/NoticeTabs.tsx');
const orgSwitch = read('src/components/OrgSwitchList.tsx');

describe('MRQC r52 S3 a11y — UnreadNoticeBadge vùng sống luôn mounted', () => {
  it('không tháo badge khỏi DOM khi chưa có số, span sr-only luôn mounted mang aria-live', () => {
    expect(badge).not.toContain('if (count === null) return null;');
    expect(badge).toContain(
      '<span className="sr-only" aria-live="polite" aria-atomic="true">{count === null ? \'\' : `${count} tin chưa đọc`}</span>',
    );
  });

  it('viên thuốc nhìn thấy chỉ hiện khi có số, chữ "(n)" và testid giữ nguyên', () => {
    expect(badge).toContain('<span data-testid="unread-notice-badge" className="inline-block max-w-full min-w-0">');
    expect(badge).toContain('{count === null ? null : (');
    expect(badge).toContain('<span className="whitespace-normal break-all">({count})</span>');
    expect(badge).toContain('aria-hidden="true"');
  });
});

describe('MRQC r52 S3 a11y — Shell nút nhóm menu đúng mẫu disclosure navigation', () => {
  it('không khai popup kiểu menu cho danh sách liên kết điều hướng thường', () => {
    expect(shell).not.toContain('aria-haspopup');
    expect(shell).not.toContain('role="menu"');
  });

  it('aria-expanded/aria-controls/Escape trả focus giữ nguyên', () => {
    expect(shell).toContain('aria-expanded={open}');
    expect(shell).toContain('aria-controls={open ? g.slug : undefined}');
    expect(shell).toContain("if (e.key === 'Escape')");
    expect(shell).toContain('groupButtonRefs.current[openGroup]?.focus();');
  });
});

describe('MRQC r52 S3 a11y — BlockedPanel tiêu đề trống có nhãn thay thế', () => {
  it('title rỗng/toàn khoảng trắng dùng fallback tiếng Việt có dấu cho cả landmark lẫn tiêu đề', () => {
    expect(blocked).toContain(
      "const displayTitle = title.trim() ? title : 'Chức năng chưa khả dụng';",
    );
    expect(blocked).toContain('aria-label={displayTitle}');
    expect(blocked).toContain('<AppAlert tone="danger" title={displayTitle}>');
    expect(blocked).not.toContain('aria-label={title}');
  });

  it('fallback endpoint vòng 35 giữ nguyên', () => {
    expect(blocked).toContain("'Chưa có nguồn dữ liệu gốc'");
  });
});

describe('MRQC r52 S3 a11y — hồi quy phạm vi đã đúng giữ nguyên', () => {
  it('NoticeTabs vùng status luôn mounted + tab mẫu ARIA', () => {
    expect(noticeTabs).toContain('<p role="status" className="sr-only">');
    expect(noticeTabs).toContain('role="tablist"');
    expect(noticeTabs).toContain('aria-selected={tab === \'chua-doc\'}');
  });

  it('OrgSwitchList vùng sống luôn mounted trống sr-only, Label-in-Name khi bận', () => {
    expect(orgSwitch).toContain('<p role="status" className={doneName ?');
    expect(orgSwitch).toContain('<p role="alert" className={error ?');
    expect(orgSwitch).toContain('`Đang chuyển… tới cơ sở ${orgDisplayName(org)}');
  });
});
