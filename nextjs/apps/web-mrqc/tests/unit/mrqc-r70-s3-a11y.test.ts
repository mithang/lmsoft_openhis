import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 70 — S3 tiếp cận (a11y), nền 1b577d92d, phạm vi duy
 * nhất LoginForm + LogoutButton + OrgSwitchList + test này;
 * không chạm Shell.tsx/globals.css/component có next/link nội
 * dung (S2)/endpoint/payload/logic xác thực/chuyển cơ sở, chữ
 * nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận
 * 47/47, review 70/100. Ba component này chưa được áp mẫu
 * "vùng status thông báo tiến trình + aria-describedby lý do
 * khóa" của OrgSwitchList vòng 56 / các vòng 53–69: LoginForm
 * và LogoutButton dừng ở vòng 49, OrgSwitchList vòng 56 mới
 * thông báo tiến trình chứ nút bị khóa chưa trỏ tới lý do.
 *
 * Khiếm khuyết thật còn sót (rà vùng sống luôn mounted, focus
 * không rơi body, Label-in-Name, aria-describedby lý do khóa —
 * phần đúng khóa hồi quy bên dưới):
 * (1) LoginForm: lúc đang đăng nhập chỉ có nút đổi chữ/tên truy
 *     cập + aria-busy — đổi tên nút đang giữ focus không được
 *     trình đọc màn hình thông báo tin cậy (lý do vòng 56 thêm
 *     vùng status cho OrgSwitchList), vùng alert lỗi trống suốt
 *     lúc tải, và nút aria-disabled không aria-describedby nên
 *     bấm/giọng nói gọi lại "Đăng nhập" không nghe lý do khóa.
 *     Sửa: vùng status sr-only luôn mounted điền chữ đang đăng
 *     nhập khi bận, nút trỏ aria-describedby tới vùng đó khi
 *     khóa, biểu mẫu aria-busy trong lúc gửi.
 * (2) LogoutButton: cùng khiếm khuyết — đang đăng xuất không
 *     vùng status nào thông báo, nút aria-disabled không lý do
 *     khóa nghe được; chỉ vùng alert lỗi (trống lúc bận). Sửa:
 *     vùng status sr-only luôn mounted + aria-describedby khi
 *     bận như LoginForm.
 * (3) OrgSwitchList: một cơ sở đang chuyển thì MỌI nút chuyển
 *     còn lại cùng aria-disabled (busyId !== null) nhưng không
 *     nút nào aria-describedby — người dùng tới nút cơ sở khác
 *     chỉ nghe "Chuyển đến cơ sở này: X, mờ" không biết đang bị
 *     khóa vì đang chuyển tới cơ sở đích nào, dù vùng status
 *     vòng 56 đã có đúng câu đó. Sửa: vùng status có id, mọi
 *     nút bị khóa (kể cả nút đang chuyển) trỏ aria-describedby
 *     tới id đó; rảnh thì bỏ describedby.
 *
 * Đã rà, đúng sẵn, không sửa: BlockedPanel (landmark có tên +
 * fallback tiêu đề/endpoint vòng 52/64, dl dt/dd đúng cặp —
 * role="alert" tĩnh nằm trong AppAlert dùng chung ngoài phạm
 * vi 3 component, không đổi tại đây), NoticeGroups (chỉ truyền
 * caption/nhãn cho ManageBrowse đã gia cố vòng 67, không phần
 * tử tương tác riêng), LoginForm focus về ô sai + alert luôn
 * mounted + Label-in-Name khi bận (vòng 34/49), LogoutButton
 * alert luôn mounted + aria-disabled giữ focus (vòng 13/39),
 * OrgSwitchList vùng sống luôn mounted + tên nút kèm cơ sở đích
 * (vòng 20/37/56), không disabled gốc ở ba component.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc LoginForm/LogoutButton/OrgSwitchList; nền dựng bằng
 * git show 1b577d92d ba component vào thư mục tạm cạnh app,
 * không stash): nền 134 file, 988 test/149 FAIL đỏ sẵn; sau
 * sửa 135 file gồm test này, 998 test/149 FAIL — đối chiếu
 * theo tên test hai tập FAIL giống hệt nhau, 0 FAIL mới, 0
 * FAIL hết, +10 test mới xanh; test này đỏ trước sửa 6/10
 * (4 khóa hồi quy xanh), xanh sau sửa 10/10. Không assertion
 * cũ nào bị chạm nên parent không cần cập nhật assertion khi
 * merge (chuỗi ghim nguyên văn vòng 39/49/52/56 đều giữ).
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước.
 */
const login = readFileSync(join(process.cwd(), 'src/components/LoginForm.tsx'), 'utf8');
const logout = readFileSync(join(process.cwd(), 'src/components/LogoutButton.tsx'), 'utf8');
const orgSwitch = readFileSync(join(process.cwd(), 'src/components/OrgSwitchList.tsx'), 'utf8');

describe('MRQC r70 S3 a11y — LoginForm thông báo tiến trình + lý do khóa nút gửi', () => {
  it('vùng status sr-only luôn mounted, điền chữ đang đăng nhập khi bận', () => {
    expect(login).toContain('<p id="mrqc-login-status" role="status" className="sr-only">');
    expect(login).toContain("{loading ? 'Đang đăng nhập, vui lòng chờ…' : ''}");
    // Không mount vùng status theo điều kiện kèm nội dung.
    expect(login).not.toContain('{loading ? (\n            <p id="mrqc-login-status"');
  });

  it('nút gửi aria-describedby trỏ vùng status khi khóa, biểu mẫu aria-busy lúc gửi', () => {
    expect(login).toContain("aria-describedby={loading ? 'mrqc-login-status' : undefined}");
    expect(login).toContain('<form noValidate onSubmit={onSubmit} aria-busy={loading || undefined}');
  });

  it('hồi quy: alert lỗi luôn mounted, focus ô sai, Label-in-Name khi bận giữ nguyên', () => {
    expect(login).toContain('id="mrqc-login-error"');
    expect(login).toContain('role="alert"');
    expect(login).toContain("aria-describedby={fieldError === 'username' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain("aria-describedby={fieldError === 'password' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain("aria-label={loading ? 'Đang xử lý… đăng nhập' : undefined}");
    expect(login).toContain("{loading ? 'Đang xử lý…' : 'Đăng nhập'}");
    expect(login).toContain('aria-disabled={loading || undefined}');
  });
});

describe('MRQC r70 S3 a11y — LogoutButton thông báo tiến trình + lý do khóa', () => {
  it('vùng status sr-only luôn mounted, điền chữ đang đăng xuất khi bận', () => {
    expect(logout).toContain('<span id="mrqc-logout-status" role="status" className="sr-only">');
    expect(logout).toContain("{busy ? 'Đang đăng xuất, vui lòng chờ…' : ''}");
    expect(logout).not.toContain('{busy ? (\n      <span id="mrqc-logout-status"');
  });

  it('nút đăng xuất aria-describedby trỏ vùng status khi khóa', () => {
    expect(logout).toContain("aria-describedby={busy ? 'mrqc-logout-status' : undefined}");
  });

  it('hồi quy: alert lỗi luôn mounted, Label-in-Name khi bận, guard bấm đúp giữ nguyên', () => {
    expect(logout).toContain(
      "<span role=\"alert\" className={error ? 'max-w-full min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800' : 'sr-only'}>",
    );
    expect(logout).toContain("{error ?? ''}");
    expect(logout).toContain("aria-label={busy ? 'Đang xử lý… đăng xuất' : undefined}");
    expect(logout).toContain("{busy ? 'Đang xử lý…' : 'Đăng xuất'}");
    expect(logout).toContain('aria-disabled={busy || undefined}');
    expect(logout).toContain('if (busyRef.current) return;');
  });
});

describe('MRQC r70 S3 a11y — OrgSwitchList nút bị khóa nghe được lý do', () => {
  it('vùng status tiến trình có id đích cho aria-describedby', () => {
    expect(orgSwitch).toContain('id="mrqc-org-switch-status"');
    // Chuỗi mở thẻ vùng status vòng 37/52 giữ nguyên phía trước id.
    expect(orgSwitch).toContain('<p role="status" className={doneName ?');
  });

  it('mọi nút chuyển trỏ aria-describedby tới vùng status khi có cơ sở đang chuyển', () => {
    expect(orgSwitch).toContain(
      "aria-describedby={busyId !== null ? 'mrqc-org-switch-status' : undefined}",
    );
    expect(orgSwitch).toContain('aria-disabled={busyId !== null || undefined}');
  });

  it('hồi quy: vùng sống luôn mounted, tên nút kèm cơ sở đích, Label-in-Name khi bận', () => {
    expect(orgSwitch).toContain('<p role="alert" className={error ?');
    expect(orgSwitch).toContain('`Đang chuyển… tới cơ sở ${orgDisplayName(org)}');
    expect(orgSwitch).toContain('`Chuyển đến cơ sở này: ${orgDisplayName(org)}');
    expect(orgSwitch).toContain("{busyId === org.organizeId ? 'Đang chuyển…' : 'Chuyển đến cơ sở này'}");
    expect(orgSwitch).toContain('data-testid="org-switch-list"');
  });
});

describe('MRQC r70 S3 a11y — không disabled gốc làm rơi focus ở ba component', () => {
  it('không thuộc tính disabled trần (chỉ aria-disabled + guard handler)', () => {
    for (const src of [login, logout, orgSwitch]) {
      expect(src).not.toMatch(/\sdisabled=[{"]/);
    }
  });
});
