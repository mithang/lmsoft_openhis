import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 4 — S3 tiếp cận (a11y) trong src/components (đo trên nền
 * d9d241f59). Khuyết thật còn lại sau vòng 1–3 S3:
 * (1) 11 khối lỗi đặt role="alert" trên div chứa nút "Thử lại": nội
 *     dung tương tác nằm trong vùng cảnh báo (trình đọc màn hình đọc
 *     cả nút như một phần thông báo), và nhiều trang có 2–3 nút cùng
 *     tên truy cập trần "Thử lại" không phân biệt được tải cái gì;
 *     nút cũng thiếu focus-visible một xanh mẫu 3.
 * (2) ManageBrowse (dùng khắp portal): dòng đếm kết quả không phải
 *     vùng sống nên lọc/tìm xong trình đọc màn hình không được báo;
 *     phân trang là div trần, nút "Trang trước/sau" không nói thuộc
 *     bảng nào/tới trang mấy (nhiều bảng cùng trang trùng tên); ô
 *     trống hiện dấu "—" trần và mũi tên "↳" bị đọc thành ký tự;
 *     vùng chi tiết tên chung chung trùng nhau giữa các bảng.
 * (3) Lưới SSO (nhật ký/vai trò): biểu mẫu tìm không có tên landmark
 *     tìm kiếm, ô tìm chưa khai type="search", dòng tổng số không
 *     phải vùng sống, landmark phân trang và nút Trước/Sau không
 *     phân biệt được hai lưới.
 * (4) Shell: liên kết bỏ qua điều hướng khi hiện chỉ cao ~36px
 *     (dưới đích chạm 44px), mục menu/nút nhóm/mục thả xuống/summary
 *     thiếu focus-visible mẫu 3 tại chỗ, nút nhóm chưa gắn
 *     aria-controls tới danh sách thả xuống.
 * (5) Cây mẫu bệnh án: dòng đếm không phải vùng sống; section mẫu
 *     chưa ghép đặt role="status" bao cả các nút chọn mẫu (vùng
 *     sống chứa nội dung tương tác); nút loại/mẫu chỉ đọc tên trần
 *     (trùng với nút mở rộng cùng tên, mũi tên ↳ bị đọc), ô chi
 *     tiết trống là dấu gạch trần.
 * (6) Cấu hình hệ thống: dòng đếm và thông báo đã lưu không phải
 *     vùng sống; biểu mẫu truy vấn thiếu tên tìm kiếm + type search;
 *     inputCls/btnCls thiếu focus-visible (btn còn bg-teal cũ).
 * (7) Đăng nhập: liên kết cổng chung mở thẻ mới nhưng tên truy cập
 *     không báo; các ô nhập dùng focus ring teal cũ (box-shadow,
 *     mất ở forced-colors) thay vì outline một xanh #003087.
 * (8) Tab thông báo thiếu focus-visible và còn bg-teal-700 cho tab
 *     đang chọn; lỗi đăng xuất chữ đỏ trên thanh xanh đậm tương
 *     phản kém; liên kết chức năng theo hồ sơ, nút Hủy sửa, ô số
 *     lỗi chấm điểm thiếu focus-visible tại chỗ.
 * Giữ nguyên nghiệp vụ/payload/điều hướng/testid và hình học mẫu 3
 * (trắng, một xanh #003087, full màn hình). aria-pressed nút chọn
 * hồ sơ/xem chi tiết giữ nguyên theo khóa vòng 2.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 * Ô trống dấu gạch trong các bảng fmt/text từng component (ngoài
 * ManageBrowse/BllxTree) còn trần — nhiều chuỗi render bị test cũ
 * khóa nguyên văn, để vòng sau xử lý cùng lúc với cập nhật khóa.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
const RETRY_CLS = `min-h-[44px] rounded-md border border-red-300 px-3 font-semibold ${FOCUS}`;

const chamDiem = comp('ChamDiemClient.tsx');
const donXin = comp('DonXinClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const patient = comp('PatientSearch.tsx');
const staff = comp('StaffByDuty.tsx');
const sysConfig = comp('SysConfigClient.tsx');
const tinNhan = comp('TinNhanClient.tsx');
const manageBrowse = comp('ManageBrowse.tsx');
const ssoGrids = comp('SsoAdminGrids.tsx');
const shell = comp('Shell.tsx');
const bllxTree = comp('BllxTree.tsx');
const login = comp('LoginForm.tsx');
const noticeTabs = comp('NoticeTabs.tsx');
const logout = comp('LogoutButton.tsx');

describe('MRQC r4 S3 a11y — components', () => {
  it('11 khối lỗi: role alert chỉ trên chữ, nút Thử lại ngoài vùng cảnh báo + tên riêng + focus mẫu 3', () => {
    const cases: [string, string[]][] = [
      [chamDiem, ['Thử lại tải danh sách loại mẫu bệnh án', 'Thử lại tải bảng chấm điểm']],
      [donXin, ['Thử lại tải danh sách đơn xin']],
      [hangMuc, ['Thử lại tải danh sách loại mẫu bệnh án', 'Thử lại tải danh sách hạng mục']],
      [patient, ['Thử lại tìm hồ sơ']],
      [staff, ['Thử lại tải danh sách nhân viên']],
      [sysConfig, ['Thử lại tải danh sách cấu hình']],
      [tinNhan, ['Thử lại tải danh sách bác sĩ', 'Thử lại tải tin chờ xử lý', 'Thử lại tải tin đã gửi']],
    ];
    let total = 0;
    for (const [src, labels] of cases) {
      // Không còn div role=alert bao nút; chữ lỗi nằm trong span alert.
      expect(src).not.toMatch(/<div[^>]*role="alert"[^>]*>\s*<span>/);
      expect(src).not.toMatch(/<div role="alert"[^>]*>\s*<span>/);
      for (const label of labels) {
        total += 1;
        expect(src).toContain(`aria-label="${label}"`);
      }
      expect(src.split(RETRY_CLS).length - 1).toBe(labels.length);
      expect(src.split('<span role="alert">').length - 1).toBeGreaterThanOrEqual(labels.length);
    }
    expect(total).toBe(11);
  });

  it('ManageBrowse: đếm là vùng sống, phân trang landmark theo bảng + trang đích, ô trống có sr-only', () => {
    expect(manageBrowse).toContain('role="status" data-testid="manage-browse-count"');
    expect(manageBrowse).toContain('aria-label={`Phân trang ${caption}`}');
    expect(manageBrowse).toContain(
      "aria-label={page > 1 ? `Trang trước ${caption}, tới trang ${page - 1}` : `Trang trước ${caption}`}",
    );
    expect(manageBrowse).toContain(
      "aria-label={page < totalPages ? `Trang sau ${caption}, tới trang ${page + 1}` : `Trang sau ${caption}`}",
    );
    expect(manageBrowse).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(manageBrowse).toContain('<span aria-hidden="true">—</span>');
    expect(manageBrowse).toContain('<span aria-hidden="true">↳ </span>');
    expect(manageBrowse).toContain('aria-label={`Chi tiết dòng đã chọn trong ${caption}`}');
    expect(manageBrowse).toContain('type="search"');
    expect(manageBrowse).toContain('enterKeyHint="search"');
  });

  it('lưới SSO: biểu mẫu tìm có tên, ô type search, đếm vùng sống, phân trang phân biệt hai lưới', () => {
    expect(ssoGrids).toContain('role="search"');
    expect(ssoGrids).toContain('aria-label={searchLabel}');
    expect(ssoGrids).toContain('type="search"');
    expect(ssoGrids).toContain('enterKeyHint="search"');
    expect(ssoGrids).toContain('role="status" data-testid={`${testId}-count`}');
    expect(ssoGrids).toContain('aria-label={`Phân trang ${gridLabel}`}');
    expect(ssoGrids).toContain('gridLabel="nhật ký hệ thống"');
    expect(ssoGrids).toContain('gridLabel="danh sách vai trò hệ thống"');
    expect(ssoGrids).not.toContain('aria-label="Phân trang"');
    expect(ssoGrids).toContain('`Trang trước ${gridLabel}, tới trang ${page - 1}`');
    expect(ssoGrids).toContain('`Trang sau ${gridLabel}, tới trang ${page + 1}`');
  });

  it('Shell: bỏ qua điều hướng đủ 44px khi hiện, menu focus mẫu 3, nút nhóm gắn aria-controls', () => {
    expect(shell).toContain('focus:min-h-[44px]');
    expect(shell).toContain('focus:inline-flex');
    expect(shell).toContain('aria-controls={`mrqc-nav-group-${g.name}`}');
    expect(shell).toContain('id={`mrqc-nav-group-${g.name}`}');
    // Mục đơn, nút nhóm, mục thả xuống, summary: 4 chỗ focus-visible.
    expect(shell.split(FOCUS).length - 1).toBeGreaterThanOrEqual(4);
  });

  it('cây mẫu bệnh án: đếm vùng sống, section chưa ghép không bao nút trong vùng sống, nút có tên riêng', () => {
    expect(bllxTree).toContain('role="status" data-testid="bllx-tree-count"');
    expect(bllxTree).not.toMatch(/aria-label="Mẫu chưa ghép được vào loại"[\s\S]{0,200}role="status"/);
    expect(bllxTree).toContain('type="search"');
    expect(bllxTree).toContain('enterKeyHint="search"');
    expect(bllxTree).toContain('aria-label={`Xem chi tiết loại ${fmt(firstNonBlank(node.type.Bllxmc, node.type.Bllx))}`}');
    expect(bllxTree.split('aria-label={`Xem chi tiết mẫu ${fmt(firstNonBlank(tpl.Mbmc, tpl.Mbbm))}').length - 1).toBe(2);
    expect(bllxTree.split('<span aria-hidden="true">↳ </span>').length - 1).toBe(2);
    expect(bllxTree).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });

  it('cấu hình hệ thống: đếm + đã lưu là vùng sống, truy vấn có tên tìm kiếm, focus mẫu 3', () => {
    expect(sysConfig).toContain('<p className="mb-2 text-sm text-slate-600" role="status">');
    expect(sysConfig).toContain('role="search"');
    expect(sysConfig).toContain('aria-label="Tìm kiếm cấu hình hệ thống"');
    expect(sysConfig).toContain('type="search"');
    expect(sysConfig).toContain('enterKeyHint="search"');
    expect(sysConfig).toContain(`bg-[#003087] px-4 py-2 text-sm font-semibold text-white ${FOCUS} disabled:opacity-50`);
    expect(sysConfig).toContain('bg-teal-50 px-3 py-2 text-sm text-teal-900" role="status"');
  });

  it('đăng nhập: liên kết thẻ mới báo trong tên truy cập + focus mẫu 3, ô nhập outline một xanh', () => {
    expect(login).toContain('<span className="sr-only"> (mở trong thẻ mới)</span>');
    expect(login.split(FOCUS).length - 1).toBeGreaterThanOrEqual(3);
    expect(login).not.toContain('focus:ring-teal-600');
  });

  it('tab thông báo, đăng xuất, liên kết hồ sơ, hủy sửa, ô số lỗi: focus/tương phản mẫu 3', () => {
    expect(noticeTabs.split(FOCUS).length - 1).toBe(2);
    expect(noticeTabs).not.toContain('bg-teal-700');
    expect(noticeTabs).toContain("tab === 'chua-doc' ? 'bg-[#003087] text-white'");
    expect(logout).toContain('rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800'); // r11 S2: chữ >=14px
    expect(patient).toContain(
      `className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 ${FOCUS}"`,
    );
    expect(hangMuc).toContain(
      `className="min-h-[44px] rounded-md border border-slate-300 px-4 text-sm ${FOCUS}"`,
    );
    expect(chamDiem).toContain(
      `className="min-h-[44px] w-24 rounded-md border border-slate-300 px-2 text-base ${FOCUS}"`,
    );
  });

  it('ô nhập dùng chung bỏ ring teal (box-shadow mất ở forced-colors), thay outline #003087', () => {
    for (const src of [chamDiem, hangMuc, tinNhan, staff, ssoGrids, bllxTree, manageBrowse, patient]) {
      expect(src).not.toContain('focus:ring-teal-600');
      expect(src).not.toContain('focus:border-teal-700');
    }
  });
});
