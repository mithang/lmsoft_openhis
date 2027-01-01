import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 37 — S3 tiếp cận (a11y), nền bae57cb5e, phạm vi
 * OrgSwitchList (chi tiết/chuyển cơ sở) + SsoAdminGrids (bảng);
 * tránh Shell/Notice/Logout và các họ vừa sửa r33–r36.
 *
 * Khuyết thật còn lại:
 * (1) OrgSwitchList: thông báo chuyển cơ sở thành công
 *     (role="status", chữ nạp từ sessionStorage sau khi tải lại
 *     trang) và lỗi chuyển cơ sở (role="alert") chỉ mount khi
 *     đã có chữ — vùng sống chèn kèm nội dung không được thông
 *     báo tin cậy (mẫu đã sửa ở TinNhanClient r31, DrgGroupForm/
 *     SysConfigClient r36 nhưng họ này còn sót). Phải luôn
 *     mounted, trống thì sr-only, chữ đổi trong vùng đã hiện diện.
 * (2) OrgSwitchList: tên cơ sở rỗng/toàn khoảng trắng đã có nhãn
 *     nhìn thấy "Chưa có tên cơ sở" (r35 S2) nhưng aria-label nút
 *     chuyển và thông báo thành công vẫn dùng org.name thô —
 *     tên truy cập kết thúc bằng ": " trơ, không phân biệt được
 *     đích chuyển (chuyển nhầm cơ sở là làm việc trên dữ liệu cơ
 *     sở khác). Tên dùng cho trình đọc phải lùi về cùng nhãn
 *     thay thế như chữ nhìn thấy.
 * (3) SsoAdminGrids: cảnh báo "từ khóa đã thay đổi nhưng chưa
 *     được tìm" role="status" chỉ mount kèm nội dung khi người
 *     dùng sửa ô từ khóa — cùng khuyết (1) ở họ bảng.
 * (4) SsoAdminGrids: nút Tìm kiếm khi đang tải hiện chữ
 *     "Đang xử lý…" nhưng aria-label cố định "Tìm kiếm <lưới>"
 *     không chứa chữ đang hiện — vi phạm Label in Name
 *     (WCAG 2.5.3), điều khiển bằng giọng nói nói đúng chữ
 *     nhìn thấy không khớp. Tên khi bận bắt đầu bằng chữ đang
 *     hiện rồi thêm ngữ cảnh lưới (mẫu r36).
 * (5) SsoAdminGrids: ô từ khóa thiếu name (đã có autoComplete
 *     ="off") — trình duyệt khó nhận diện mục đích ô (WCAG
 *     1.3.5); name riêng theo lưới vì hai lưới cùng một trang.
 *
 * Không đổi endpoint/payload/điều kiện chuyển cơ sở/khóa chống
 * bấm đúp/aria-disabled/aria-busy/phân trang. Assertion cũ bị
 * thay thế có chủ đích, parent cập nhật khi merge ngữ nghĩa:
 * mrqc-r5/r17/r27/r30-s3 khóa aria-label cố định của nút Tìm
 * kiếm SSO (tên mới khi không bận giữ nguyên "Tìm kiếm <lưới>",
 * chỉ thêm nhánh khi bận); mrqc-r20-s3 khóa aria-label nút
 * chuyển cơ sở dùng org.name thô (tên mới qua orgDisplayName,
 * cơ sở có tên giữ nguyên chữ); dot1608 khóa "{keywordChanged ? ("
 * (chữ cảnh báo giữ nguyên, chỉ đổi cách mount vùng sống).
 * Đo trên nền: 2 test đỏ sẵn (dot1608 SysConfig, r27 cấu hình)
 * không liên quan; sau sửa thêm đúng 7 assertion trên đỏ.
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không nhận đã kiểm bằng screen reader, không giả PASS;
 * test chỉ khóa cấu trúc ARIA/tên truy cập trong mã. Residual:
 * khối lỗi lưới SSO chứa nút Thử lại tương tác (ErrorState dùng
 * chung) vẫn mount có điều kiện như r36 đã ghi — focus thử lại
 * đã giữ từ r27, để vòng được sửa component dùng chung/test cũ.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const org = read('src/components/OrgSwitchList.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');

describe('MRQC r37 S3 a11y — OrgSwitchList vùng sống luôn mounted', () => {
  it('thành công: p role="status" luôn mounted, trống sr-only, có tên mới hiện hộp', () => {
    expect(org).not.toContain('{doneName ? (');
    expect(org).toContain("className={doneName ? 'mt-3 border-l-4");
    expect(org).toContain(": 'sr-only'}");
    expect(org).toContain('role="status"');
    expect(org).toContain('`Đã chuyển sang cơ sở: ${doneName}. Dữ liệu các trang từ nay theo cơ sở này.`');
  });

  it('lỗi: p role="alert" luôn mounted, trống sr-only, có lỗi mới hiện hộp đỏ', () => {
    expect(org).not.toContain('{error ? (');
    expect(org).toContain("className={error ? 'mt-3 border-l-4");
    expect(org).toContain('role="alert"');
    expect(org).toContain('{error ?? \'\'}');
  });
});

describe('MRQC r37 S3 a11y — OrgSwitchList tên cơ sở rỗng có nhãn thay thế trong tên truy cập', () => {
  it('có hàm tên hiển thị lùi về "Chưa có tên cơ sở" khi tên rỗng/toàn khoảng trắng', () => {
    expect(org).toContain('function orgDisplayName(org: SwitchableOrg): string {');
    expect(org).toContain("return org.name.trim() ? org.name : 'Chưa có tên cơ sở';");
  });

  it('aria-label cả hai trạng thái và thông báo lưu qua tải lại đều dùng tên hiển thị', () => {
    expect(org).toContain('`Đang chuyển… tới cơ sở ${orgDisplayName(org)}');
    expect(org).toContain('`Chuyển đến cơ sở này: ${orgDisplayName(org)}');
    expect(org).toContain('window.sessionStorage.setItem(SWITCHED_ORG_KEY, orgDisplayName(org));');
    expect(org).not.toContain('tới cơ sở ${org.name}');
    expect(org).not.toContain('cơ sở này: ${org.name}');
  });

  it('regression: aria-disabled/aria-busy giữ focus, khóa bấm đúp, chữ nhìn thấy giữ nguyên', () => {
    expect(org).toContain('aria-disabled={busyId !== null || undefined}');
    expect(org).toContain('aria-busy={busyId === org.organizeId || undefined}');
    expect(org).toContain('if (busyRef.current || org.isCurrent) return;');
    expect(org).toContain("{busyId === org.organizeId ? 'Đang chuyển…' : 'Chuyển đến cơ sở này'}");
    expect(org).not.toMatch(/\sdisabled=\{/);
  });
});

describe('MRQC r37 S3 a11y — SsoAdminGrids cảnh báo từ khóa luôn mounted', () => {
  it('p role="status" không mount có điều kiện, trống sr-only khi từ khóa chưa đổi', () => {
    expect(sso).not.toContain('{keywordChanged ? (');
    expect(sso).toContain("className={keywordChanged ? 'mb-2 min-w-0");
    expect(sso).toContain(": 'sr-only'}");
    expect(sso).toContain('Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm');
  });
});

describe('MRQC r37 S3 a11y — SsoAdminGrids nút Tìm kiếm Label-in-Name khi bận + name ô từ khóa', () => {
  it('khi bận tên truy cập bắt đầu bằng chữ đang hiện, khi rảnh giữ nguyên tên cũ', () => {
    expect(sso).toContain(
      "aria-label={loading ? `Đang xử lý… tìm kiếm ${gridLabel}` : `Tìm kiếm ${gridLabel}`}",
    );
    expect(sso).toContain("{loading ? 'Đang xử lý…' : 'Tìm kiếm'}");
  });

  it('ô từ khóa có name riêng theo lưới, giữ autoComplete="off"', () => {
    expect(sso).toContain('name={`${testId}-keyword`}');
    expect(sso).toContain('autoComplete="off"');
  });

  it('regression: aria-disabled/aria-busy, chặn gửi trùng, phân trang giữ nguyên', () => {
    expect(sso).toContain('aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(sso).toContain('if (loading) return;');
    expect(sso).toContain('`Trang trước ${gridLabel}, tới trang ${page - 1}`');
    expect(sso).toContain('`Trang sau ${gridLabel}, tới trang ${page + 1}`');
    expect(sso).not.toMatch(/\sdisabled=\{/);
  });
});
