import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 5 — S3 tiếp cận (a11y) trong src/components (nền 78e1396a7,
 * ma trận 48 mục, vòng 5/100). Khuyết thật còn lại sau vòng 1–4 S3
 * (forced-colors Highlight cho focus/aria-pressed/aria-selected đã có
 * ở globals.css vòng 3–4 S5 nên không lặp lại tại chỗ):
 * (1) Liên kết bỏ qua điều hướng (Shell) khi nhận focus chỉ hiện chữ
 *     xanh trên trắng, không có vòng outline focus như mọi điều khiển
 *     khác (nó dùng focus: chứ không focus-visible: nên quy tắc
 *     :focus-visible ở globals không bảo đảm áp cho nó).
 * (2) Banner giới hạn tĩnh của DRG dùng role="alert": mỗi lần mở
 *     trang trình đọc màn hình đọc dồn toàn bộ danh sách giới hạn như
 *     cảnh báo khẩn, dù đây là thông tin tĩnh; gợi ý số hồ sơ dưới ô
 *     nhập không gắn aria-describedby nên không được đọc cùng ô nhập.
 *     Bảng dữ liệu đầu vào DRG không caption, nhãn hàng là td trần
 *     (không th scope="row") nên ô giá trị không gắn được nhãn.
 * (3) Nút "Mở rộng/Thu gọn tất cả" cây mẫu bệnh án không khai
 *     aria-expanded; lý do nút bị vô hiệu khi đang tìm (đoạn gợi ý
 *     bên dưới) không gắn aria-describedby.
 * (4) Lỗi đăng nhập không gắn với hai ô nhập (aria-describedby) nên
 *     người dùng quay lại ô nhập không nghe lại được lỗi.
 * (5) Tên truy cập trùng giữa các bảng/lưới cùng trang: nút "Đóng"
 *     chi tiết ManageBrowse (nhiều bảng cùng trang) và nút "Tìm kiếm"
 *     của hai lưới SSO không nói thuộc bảng/lưới nào; bảng cấu hình
 *     hệ thống không có caption.
 * (6) Nút chọn hồ sơ còn viền/chữ teal cũ ngoài mẫu 3 một xanh; ô số
 *     lỗi chấm điểm theo dòng chỉ đọc mã hạng mục, không đọc tên hạng
 *     mục và khoảng nhập 0–20, thiếu inputMode số cho bàn phím di động.
 * (7) Nút phê duyệt đơn xin bị vô hiệu khi chưa chọn đơn nào nhưng
 *     đoạn giải thích bên cạnh không gắn aria-describedby.
 * Giữ nguyên nghiệp vụ/payload/điều hướng/testid, mẫu 3 trắng + một
 * xanh #003087 + full màn hình, tiếng Việt có dấu.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const shell = comp('Shell.tsx');
const drg = comp('DrgGroupForm.tsx');
const bllxTree = comp('BllxTree.tsx');
const login = comp('LoginForm.tsx');
const manageBrowse = comp('ManageBrowse.tsx');
const ssoGrids = comp('SsoAdminGrids.tsx');
const sysConfig = comp('SysConfigClient.tsx');
const patient = comp('PatientSearch.tsx');
const chamDiem = comp('ChamDiemClient.tsx');
const donXin = comp('DonXinClient.tsx');

describe('MRQC r5 S3 a11y — components', () => {
  it('Shell: liên kết bỏ qua điều hướng có vòng outline khi hiện, đủ 44px', () => {
    expect(shell).toContain('focus:min-h-[44px]');
    expect(shell).toContain('focus:outline-2 focus:outline-offset-2 focus:outline-[#003087]');
  });

  it('DRG: banner giới hạn tĩnh không còn role alert, gợi ý gắn aria-describedby, bảng đầu vào có caption + th scope row', () => {
    expect(drg).not.toContain('<div role="alert" className="rounded-lg border border-amber-300');
    expect(drg).toContain('role="note" aria-label="Giới hạn thật của tính năng phân nhóm DRG"');
    expect(drg).toContain("aria-describedby={zyhInvalid ? 'mrqc-drg-zyh-hint mrqc-drg-zyh-error' : 'mrqc-drg-zyh-hint'}"); // gợi ý luôn gắn, lỗi chỉ khi sai
    expect(drg).toContain('id="mrqc-drg-zyh-hint"');
    expect(drg).toContain('<caption className="sr-only">Dữ liệu đầu vào đã gửi cho bộ máy phân nhóm</caption>');
    expect(drg.split('scope="row"').length - 1).toBe(5);
  });

  it('cây mẫu bệnh án: nút mở/thu gọn tất cả khai aria-expanded + lý do vô hiệu qua aria-describedby', () => {
    expect(bllxTree).toContain('aria-expanded={allExpanded}');
    expect(bllxTree).toContain("aria-describedby={q !== '' ? 'mrqc-bllx-toggle-hint' : undefined}");
    expect(bllxTree).toContain('id="mrqc-bllx-toggle-hint"');
  });

  it('đăng nhập: lỗi gắn aria-describedby đúng ô trống (r10 S3 sửa cả-hai-ô)', () => {
    expect(login).toContain('id="mrqc-login-error"');
    expect(login).toContain("aria-describedby={fieldError === 'username' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain("aria-describedby={fieldError === 'password' ? 'mrqc-login-error' : undefined}");
  });

  it('tên truy cập theo bảng/lưới: nút Đóng chi tiết, nút Tìm kiếm lưới SSO, caption bảng cấu hình', () => {
    expect(manageBrowse).toContain('aria-label={`Đóng chi tiết dòng đã chọn trong ${caption}`}');
    expect(ssoGrids).toContain('aria-label={`Tìm kiếm ${gridLabel}`}');
    expect(sysConfig).toContain('<caption className="sr-only">Danh sách cấu hình hệ thống</caption>');
  });

  it('nút chọn hồ sơ một xanh mẫu 3; ô số lỗi đọc tên hạng mục + khoảng 0–20 + inputMode số', () => {
    expect(patient).not.toContain('border-teal-700');
    expect(patient).not.toContain('text-teal-800');
    expect(patient).toContain('border-[#003087] px-3 text-sm font-medium text-[#003087]');
    expect(chamDiem).toContain('inputMode="numeric"');
    expect(chamDiem).toContain(
      'aria-label={`Số lỗi hạng mục ${fmt(r.Code)} ${fmt(r.Name)}, nhập từ 0 đến 20`}',
    );
  });

  it('đơn xin: nút phê duyệt gắn aria-describedby tới đoạn giải thích', () => {
    expect(donXin).toContain('aria-describedby="mrqc-don-xin-approve-hint"');
    expect(donXin).toContain('id="mrqc-don-xin-approve-hint"');
  });
});
