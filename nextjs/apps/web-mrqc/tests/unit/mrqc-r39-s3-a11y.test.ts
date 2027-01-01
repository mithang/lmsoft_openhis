import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 39 — S3 tiếp cận (a11y), nền cfe607f64, phạm vi
 * src/components/ (không globals.css/lib/docs, không HO71).
 *
 * Khuyết thật còn lại trong components:
 * (1) Vùng sống chỉ mount kèm nội dung: lỗi tải ManageBrowse
 *     (role="alert" trong nhánh error), lỗi tải bác sĩ/tin chờ
 *     xử lý/tin đã gửi + dòng "Đang thử lại…" của TinNhanClient
 *     và lỗi đăng xuất LogoutButton đều chèn vào DOM cùng lúc
 *     với chữ — trình đọc màn hình không thông báo tin cậy
 *     vùng sống mới xuất hiện (mẫu TinNhanClient r31,
 *     DrgGroupForm/SysConfigClient r36, OrgSwitchList/
 *     SsoAdminGrids r37, UsersClient r38). Phải luôn mounted,
 *     trống thì sr-only, chữ đổi trong vùng đã hiện diện; nút
 *     Thử lại tách khỏi vùng sống (phần tử tương tác không nằm
 *     trong vùng sống) nhưng vẫn còn mounted suốt lúc thử lại
 *     và focus thử lại thành công giữ nguyên đường cũ.
 * (2) Label in Name (WCAG 2.5.3): nút lọc trạng thái tin hiện
 *     chữ trạng thái ("Tất cả"/"Đã gửi"…) nhưng tên truy cập
 *     cũ bắt đầu "Lọc tin đã gửi theo trạng thái: …"; nút phân
 *     trang SsoAdminGrids hiện "Trước"/"Sau" nhưng tên cũ bắt
 *     đầu "Trang trước/Trang sau …"; nút chi tiết BllxTree
 *     hiện tên loại/mẫu nhưng tên cũ bắt đầu "Xem chi tiết
 *     loại/mẫu …". Điều khiển bằng giọng nói nói đúng chữ
 *     trên nút không khớp. Tên mới bắt đầu bằng đúng chữ đang
 *     hiện rồi mới tới ngữ cảnh.
 * (3) Ô nhập thiếu name/autoComplete (WCAG 1.3.5, mẫu r37/r38):
 *     ManageBrowse (ô điều kiện máy chủ theo f.name, ô tìm
 *     trong danh sách đã tải, ô lọc client-side), TinNhanClient
 *     (ô chọn/nhập mã bác sĩ, ô động theo f.name) và checkbox
 *     chọn đơn DonXinClient chưa có name nên trình duyệt khó
 *     nhận diện mục đích ô; đặt name riêng, autoComplete="off"
 *     cho ô nhập liệu nghiệp vụ (checkbox chỉ name).
 *
 * Không đổi endpoint/payload/điều kiện lọc/phân trang/khóa
 * aria-disabled/aria-busy/focus thử lại, chữ nhìn thấy giữ
 * nguyên, không disabled gốc. Assertion cũ bị thay thế có chủ
 * đích, parent cập nhật khi merge ngữ nghĩa (đo trên bộ liên
 * quan r4/r29–r38: nền 6 test đỏ sẵn, sau sửa 14 đỏ — 8 test
 * mới đỏ đúng các assertion sau): mrqc-r29-s3 (2 test: aria-
 * label cũ nút lọc trạng thái tin + span "Đang thử lại…" mount
 * có điều kiện), mrqc-r30-s3 (2 test: chuỗi thẻ ô nhập mã bác
 * sĩ trực tiếp chưa có name + aria-label cũ nút lọc),
 * mrqc-r33-s3 (1 test: khối lỗi ManageBrowse trong nhánh
 * error), mrqc-r37-s3 (1 test: aria-label phân trang SSO cũ),
 * mrqc-r4-s3 (2 test mới: aria-label phân trang SSO cũ +
 * "Xem chi tiết loại/mẫu …" của BllxTree; 5 test r4 còn lại
 * và 1 test r30 SSO đã đỏ sẵn trên nền). Trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca) BLOCKED trong VM — không nhận đã kiểm
 * bằng screen reader, không giả PASS; test chỉ khóa cấu trúc
 * ARIA/tên truy cập/focus trong mã. Residual: khối lỗi
 * ErrorState dùng chung (packages/ui-web, ngoài phạm vi
 * components của app) vẫn mount có điều kiện ở SsoAdminGrids/
 * ToanVanHoSo như r36–r38 đã ghi; các vùng sống điều kiện còn
 * lại ở ChamDiemClient/HangMucClient/DonXinClient/
 * PatientSearch/StaffByDuty/SysConfigClient (lỗi tải kèm nút
 * Thử lại) chờ vòng sau trong cùng phạm vi components.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const manage = read('src/components/ManageBrowse.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');
const bllx = read('src/components/BllxTree.tsx');
const logout = read('src/components/LogoutButton.tsx');
const donXin = read('src/components/DonXinClient.tsx');

describe('MRQC r39 S3 a11y — vùng sống luôn mounted', () => {
  it('ManageBrowse: khối lỗi luôn mounted, trống sr-only, nút Thử lại ngoài vùng alert', () => {
    expect(manage).not.toContain('{error ? (\n          // MRQC r33 S3');
    expect(manage).toContain(
      "className={error ? 'flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}",
    );
    expect(manage).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(manage).toContain('ref={loadRetryRef}');
    expect(manage).toContain('aria-label={`Thử lại tải ${caption}`}');
    expect(manage).toContain('if (document.activeElement === loadRetryRef.current)');
  });

  it('TinNhanClient: lỗi bác sĩ luôn mounted, id describedby còn khi trống, nút ngoài vùng alert', () => {
    expect(tinNhan).not.toContain('{doctorsError ? (\n          <div');
    expect(tinNhan).toContain(
      "className={doctorsError ? 'flex min-w-0 flex-wrap items-center gap-2 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}",
    );
    expect(tinNhan).toContain('<span id="mrqc-tin-nhan-doctors-error" role="alert">');
    expect(tinNhan).toContain('aria-label="Thử lại tải danh sách bác sĩ"');
  });

  it('TinNhanClient: lỗi + đang thử lại hai danh sách luôn mounted, trống sr-only', () => {
    expect(tinNhan).not.toContain('{dclError ? (\n        <div');
    expect(tinNhan).not.toContain('{sentError ? (\n        <div');
    expect(tinNhan).toContain(
      "className={dclError ? 'mt-2 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}",
    );
    expect(tinNhan).toContain(
      "className={sentError ? 'mt-2 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}",
    );
    expect(tinNhan).not.toContain("{loadingLists ? <span role=\"status\" className=\"sr-only\">Đang thử lại");
    expect(tinNhan).toContain("{dclError && loadingLists ? 'Đang thử lại tải tin chờ xử lý…' : ''}");
    expect(tinNhan).toContain("{sentError && loadingLists ? 'Đang thử lại tải tin đã gửi…' : ''}");
    expect(tinNhan).toContain('ref={dclRetryRef}');
    expect(tinNhan).toContain('ref={sentRetryRef}');
  });

  it('LogoutButton: span role="alert" luôn mounted, trống sr-only', () => {
    expect(logout).not.toContain('{error ? (\n        <span role="alert"');
    expect(logout).toContain(
      "className={error ? 'max-w-full min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800' : 'sr-only'}",
    );
    expect(logout).toContain('{error ?? \'\'}');
    expect(logout).toContain('aria-disabled={busy || undefined}');
  });
});

describe('MRQC r39 S3 a11y — Label in Name', () => {
  it('nút lọc trạng thái tin: tên bắt đầu bằng chữ đang hiện', () => {
    expect(tinNhan).toContain('aria-label={`${s.label} — lọc tin đã gửi theo trạng thái`}');
    expect(tinNhan).not.toContain('aria-label={`Lọc tin đã gửi theo trạng thái: ${s.label}`}');
  });

  it('phân trang SsoAdminGrids: tên bắt đầu "Trước"/"Sau" như chữ đang hiện', () => {
    expect(sso).toContain(
      'aria-label={page > 1 ? `Trước — trang trước ${gridLabel}, tới trang ${page - 1}` : `Trước — trang trước ${gridLabel}`}',
    );
    expect(sso).toContain(
      'aria-label={page < Math.max(1, grid.total) ? `Sau — trang sau ${gridLabel}, tới trang ${page + 1}` : `Sau — trang sau ${gridLabel}`}',
    );
    expect(sso).toContain('aria-disabled={loading || page <= 1 || undefined}');
  });

  it('chi tiết BllxTree: tên bắt đầu bằng tên loại/mẫu đang hiện', () => {
    expect(bllx).toContain(
      'aria-label={`${fmt(firstNonBlank(node.type.Bllxmc, node.type.Bllx))} — xem chi tiết loại`}',
    );
    expect(
      bllx.split(
        'aria-label={`${fmt(firstNonBlank(tpl.Mbmc, tpl.Mbbm))} (${fmt(tpl.Mbbm)}) — xem chi tiết mẫu`}',
      ).length - 1,
    ).toBe(2);
    expect(bllx).not.toContain('aria-label={`Xem chi tiết loại');
    expect(bllx).not.toContain('aria-label={`Xem chi tiết mẫu');
  });
});

describe('MRQC r39 S3 a11y — name/autoComplete cho ô nhập', () => {
  it('ManageBrowse: ô điều kiện/lọc client-side có name riêng + autoComplete="off"', () => {
    expect(manage).toContain('name={f.name}');
    expect(manage).toContain('name="manage-client-query"');
    expect(manage).toContain('name="manage-client-filter"');
    expect(manage.split('autoComplete="off"').length - 1).toBeGreaterThanOrEqual(4);
  });

  it('TinNhanClient: ô bác sĩ + ô động có name riêng + autoComplete="off"', () => {
    expect(tinNhan).toContain('name="zyysgh"');
    expect(tinNhan).toContain('name="zyysghDirect"');
    expect(tinNhan.split('name={f.name}').length - 1).toBe(3);
    expect(tinNhan.split('autoComplete="off"').length - 1).toBeGreaterThanOrEqual(5);
  });

  it('DonXinClient: checkbox chọn đơn có name, giữ aria-label theo đơn', () => {
    expect(donXin).toContain('name="don-xin-chon"');
    expect(donXin).toContain('type="checkbox"');
  });

  it('regression: không disabled gốc trong các file đã sửa', () => {
    for (const src of [manage, tinNhan, sso, bllx, logout, donXin]) {
      expect(src).not.toMatch(/\sdisabled=\{/);
    }
  });
});
