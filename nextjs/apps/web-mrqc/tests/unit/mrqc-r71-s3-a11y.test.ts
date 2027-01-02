import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 71 — S3 tiếp cận (a11y), nền be8c9c579, phạm vi duy
 * nhất ManageBrowse + SsoAdminGrids + test này; không chạm
 * Shell.tsx/globals.css/lib session/component khác, không đổi
 * endpoint/payload/logic tải/lọc/phân trang, chữ nhìn thấy giữ
 * nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47, review
 * 71/100. Hai lưới dùng chung này là hai component duy nhất còn
 * aria-disabled mà không một aria-describedby nào (ManageBrowse
 * vòng 67 cứu focus, SsoAdminGrids vòng 63 vùng sống luôn
 * mounted, cả hai chưa áp mẫu lý do khóa vòng 70 cho
 * LoginForm/LogoutButton/OrgSwitchList).
 *
 * Khiếm khuyết thật còn sót (rà vùng sống luôn mounted, focus
 * không rơi body, Label-in-Name khi bận, aria-describedby lý do
 * khóa — phần đúng khóa hồi quy bên dưới):
 * (1) ManageBrowse: nút gửi + nút Thử lại aria-disabled khi đang
 *     tải nhưng không trỏ tới dòng đếm status (vùng đó đã có
 *     đúng câu "Đang tải…/Đang thử lại…/đang tải lại" nhưng
 *     không id); nút Trang trước/sau aria-disabled ở biên trang
 *     cũng không trỏ tới dòng "Trang X / Y" nên chỉ nghe "Trang
 *     trước …, mờ" không biết đang ở trang đầu/cuối. Sửa: id
 *     duy nhất theo khung bằng useId (nhiều ManageBrowse cùng
 *     trang, như detailId vòng 8) cho dòng đếm + dòng số trang,
 *     nút bị khóa aria-describedby tới đúng vùng lý do, rảnh/
 *     không ở biên thì bỏ describedby.
 * (2) SsoAdminGrids: cùng khiếm khuyết ở nút Tìm kiếm/Thử lại/
 *     Trước/Sau, cộng dòng đếm status trống suốt lần tải đầu
 *     (chưa có lưới, chưa lỗi) nên dù có trỏ describedby tới đó
 *     cũng không nghe lý do, và lúc thử lại sau lỗi câu lý do
 *     nằm ở vùng status trong khối lỗi chứ không ở dòng đếm.
 *     Sửa: id theo testId (hai lưới không trùng) cho dòng đếm,
 *     vùng status thử lại và dòng số trang; điền "Đang tải
 *     {gridLabel}…" sr-only vào dòng đếm luôn mounted ở lần tải
 *     đầu; nút bị khóa trỏ describedby tới vùng đang chứa lý
 *     do (thử lại sau lỗi → vùng trong khối lỗi, còn lại →
 *     dòng đếm; biên trang → dòng số trang, đang tải → dòng
 *     đếm vì lý do khóa lúc đó là đang tải).
 *
 * Đã rà, đúng sẵn, không sửa: vùng status/alert luôn mounted
 * hai lưới (vòng 33/39/48/63), cứu focus ManageBrowse vòng 67,
 * Label-in-Name nút gửi/Thử lại khi bận (vòng 48/53/55/63),
 * aria-disabled thay disabled gốc giữ focus (vòng 10/17),
 * StaffByDuty cùng họ nút khóa chưa describedby nhưng ngoài
 * phạm vi hai file vòng này, ghi residual.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc ManageBrowse/SsoAdminGrids; nền dựng bằng git show
 * be8c9c579 hai component vào thư mục tạm rồi chép đè, không
 * stash, test này để ngoài lúc đo nền): nền 189 file, 1256
 * test/166 FAIL đỏ sẵn; sau sửa 190 file gồm test này, 1266
 * test/166 FAIL — đối chiếu theo tên test hai tập FAIL giống
 * hệt nhau, 0 FAIL mới, 0 FAIL hết, +10 test mới xanh; test
 * này đỏ trước sửa 7/10 (3 khóa hồi quy xanh), xanh sau sửa
 * 10/10. Không assertion cũ nào bị chạm nên parent không cần
 * cập nhật assertion khi merge (chuỗi ghim nguyên văn vòng
 * 30/32/48/63/67 giữ bằng span/div bọc mang id, thẻ cũ nguyên
 * vẹn).
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước. StaffByDuty nút
 * gửi/Thử lại aria-disabled chưa aria-describedby (vùng status
 * đã có câu đang tải nhưng chưa id) để vòng sau.
 */
const browse = readFileSync(join(process.cwd(), 'src/components/ManageBrowse.tsx'), 'utf8');
const sso = readFileSync(join(process.cwd(), 'src/components/SsoAdminGrids.tsx'), 'utf8');

describe('MRQC r71 S3 a11y — ManageBrowse nút bị khóa nghe được lý do', () => {
  it('id vùng lý do duy nhất theo khung bằng useId', () => {
    expect(browse).toContain('const statusId = useId();');
    expect(browse).toContain('const pageStatusId = useId();');
    expect(browse).toContain('id={statusId}');
    expect(browse).toContain('<span id={pageStatusId}><span role="status" className="text-sm text-slate-700">');
  });

  it('nút gửi + Thử lại aria-describedby trỏ dòng đếm status khi đang tải', () => {
    expect(browse).toContain(
      "aria-label={loading ? `Đang xử lý… ${searchLabel}` : undefined} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? statusId : undefined}",
    );
    expect(browse).toContain('aria-describedby={loading ? statusId : undefined}');
    // Câu lý do trong chính vùng được trỏ tới giữ nguyên.
    expect(browse).toContain('`Đang thử lại tải ${caption}…`');
    expect(browse).toContain('`Đang tải ${caption}…`');
  });

  it('nút Trang trước/sau aria-describedby trỏ dòng số trang khi ở biên', () => {
    expect(browse).toContain(
      'aria-describedby={effectivePage <= 1 ? pageStatusId : undefined}',
    );
    expect(browse).toContain(
      'aria-describedby={effectivePage >= totalPages ? pageStatusId : undefined}',
    );
    expect(browse).toContain('Trang {effectivePage} / {totalPages}');
  });

  it('hồi quy: vùng sống luôn mounted, Label-in-Name khi bận, cứu focus giữ nguyên', () => {
    expect(browse).toContain('data-testid="manage-browse-count"');
    expect(browse).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(browse).toContain(
      'aria-label={loading ? `Đang xử lý… thử lại tải ${caption}` : `Thử lại tải ${caption}`}',
    );
    expect(browse).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
    expect(browse).toContain('const detailId = useId();');
    expect(browse).toContain('rescueResultFocus');
  });
});

describe('MRQC r71 S3 a11y — SsoAdminGrids nút bị khóa nghe được lý do', () => {
  it('id vùng lý do theo testId cho dòng đếm, vùng thử lại, dòng số trang', () => {
    expect(sso).toContain('id={`${testId}-count-status`}');
    expect(sso).toContain('<div id={`${testId}-retry-status`}><p role="status"');
    expect(sso).toContain('<span id={`${testId}-page-status`}');
    // Chuỗi ghim vòng 30/63 phía trước id giữ nguyên.
    expect(sso).toContain(
      'aria-busy={loading || undefined} role="status" data-testid={`${testId}-count`}',
    );
    // Chuỗi ghim vòng 32 S2 dòng số trang giữ nguyên trong span bọc.
    expect(sso).toContain(
      '<span className="min-w-0 break-words [overflow-wrap:anywhere]">Trang {grid.page} trên {Math.max(1, grid.total)}</span>',
    );
  });

  it('dòng đếm status có câu đang tải ở lần tải đầu thay vì trống', () => {
    expect(sso).toContain("loading && !grid && !error ? `Đang tải ${gridLabel}…` : ''");
    expect(sso).toContain('Tổng số: {grid.records} dòng · trang {grid.page}/{Math.max(1, grid.total)}');
  });

  it('nút Tìm kiếm/Thử lại trỏ describedby tới vùng đang chứa lý do khóa', () => {
    expect(sso).toContain(
      'aria-describedby={loading ? (error ? `${testId}-retry-status` : `${testId}-count-status`) : undefined}',
    );
    expect(sso).toContain(
      'aria-describedby={loading ? `${testId}-retry-status` : undefined}',
    );
    expect(sso).toContain('{error && loading ? <>Đang tải lại {gridLabel}…</> : \'\'}');
  });

  it('nút Trước/Sau trỏ describedby dòng đếm khi tải, dòng số trang khi ở biên', () => {
    expect(sso).toContain(
      'aria-describedby={loading ? `${testId}-count-status` : page <= 1 ? `${testId}-page-status` : undefined}',
    );
    expect(sso).toContain(
      'aria-describedby={loading ? `${testId}-count-status` : page >= Math.max(1, grid.total) ? `${testId}-page-status` : undefined}',
    );
  });

  it('hồi quy: vùng sống luôn mounted, Label-in-Name khi bận giữ nguyên', () => {
    expect(sso).toContain('data-testid={`${testId}-reloading`}');
    expect(sso).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(sso).toContain(
      'aria-label={loading ? `Đang xử lý… tìm kiếm ${gridLabel}` : `Tìm kiếm ${gridLabel}`}',
    );
    expect(sso).toContain(
      'aria-label={loading ? `Đang xử lý… thử lại tải ${gridLabel}` : `Thử lại tải ${gridLabel}`}',
    );
    expect(sso).toContain("{loading ? 'Đang xử lý…' : 'Tìm kiếm'}");
  });
});

describe('MRQC r71 S3 a11y — không disabled gốc làm rơi focus ở hai lưới', () => {
  it('không thuộc tính disabled trần (chỉ aria-disabled + guard handler)', () => {
    for (const src of [browse, sso]) {
      expect(src).not.toMatch(/\sdisabled=[{"]/);
    }
  });
});
