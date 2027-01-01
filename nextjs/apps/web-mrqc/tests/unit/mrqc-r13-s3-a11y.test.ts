import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 13 — S3 tiếp cận (a11y), chỉ src/components
 * (BllxTree/DonXinClient/LogoutButton), không src/app/lib/
 * globals/docs (nền a1fc4d1b2). Khuyết thật còn sót sau vòng 12:
 * ba nút cuối trong components còn dùng `disabled` thật —
 * (1) Mở/thu gọn tất cả + nút +/- từng loại ở cây bệnh án bị
 * disabled khi đang tìm kiếm: nút rời khỏi thứ tự Tab nên
 * aria-describedby tới gợi ý "Đang tìm kiếm…" không bao giờ tới
 * được bằng bàn phím, người dùng không biết vì sao nút khóa;
 * (2) Phê duyệt đơn đã chọn disabled khi chưa chọn đơn (gợi ý
 * kèm theo cũng không tới được) và loading={approving} của
 * AppButton tự disabled ngay sau khi bấm — lỗi phê duyệt thì
 * focus đã rơi về body; (3) Đăng xuất disabled+loading khi
 * đang xử lý — cùng rơi focus, lỗi đăng xuất hiện mà vị trí
 * bàn phím mất. Sửa một họ như vòng 10–12: aria-disabled +
 * chặn handler (giữ focus trong thứ tự Tab, gợi ý đọc được,
 * không gửi trùng), trạng thái mờ/con trỏ cấm giữ bằng lớp
 * điều kiện, chữ "Đang xử lý…" + aria-busy thay loading.
 * Giữ nguyên nghiệp vụ/payload/testid, mẫu 3 một xanh #003087,
 * tiếng Việt có dấu, đích chạm 44px giữ nguyên.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/focus/44px, không chứng minh trải nghiệm đọc màn hình.
 * Residual ngoài phạm vi slice cho parent: các nút submit còn
 * loading={...} (ChamDiem/HangMuc/Login/ManageBrowse/
 * PatientSearch/StaffByDuty/TinNhan) vẫn bị AppButton
 * (packages/ui-web) tự disabled khi loading — sửa gốc ở
 * AppButton hoặc từng nút là quyết định của parent.
 * Residual khi merge: dot1599 + mrqc-r8-s3 khóa nguyên văn
 * `disabled={q !== ''}` ở BllxTree — cập nhật 2 assertion sang
 * aria-disabled, nghiệp vụ khóa khi tìm kiếm giữ nguyên.
 * mrqc-r2-s3 đỏ sẵn trên nền a1fc4d1b2 ở src/app (trang chủ/
 * người dùng, ngoài diff slice này) — parent xử lý khi merge.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const bllxTree = comp('BllxTree.tsx');
const donXin = comp('DonXinClient.tsx');
const logout = comp('LogoutButton.tsx');

describe('MRQC r13 S3 a11y — cây bệnh án: nút mở/thu gọn giữ focus khi đang tìm', () => {
  it('Mở/thu gọn tất cả: aria-disabled + gợi ý tới được, không disabled', () => {
    expect(bllxTree).toContain("aria-disabled={q !== '' || undefined}");
    expect(bllxTree).toContain("aria-describedby={q !== '' ? 'mrqc-bllx-toggle-hint' : undefined}");
    expect(bllxTree).toContain('id="mrqc-bllx-toggle-hint"');
    expect(bllxTree).toContain('aria-expanded={allExpanded}');
    // Chặn handler thay disabled: đang tìm thì bấm/Enter không đổi trạng thái.
    expect(bllxTree).toContain("if (!tree || q !== '') return;");
    expect(bllxTree).not.toContain("disabled={q !== ''}");
  });

  it('nút +/- từng loại: aria-disabled theo dòng, chặn onClick, mờ bằng lớp aria-disabled', () => {
    expect(bllxTree.match(/aria-disabled=\{q !== '' \|\| undefined\}/g)).toHaveLength(2);
    expect(bllxTree).toContain(
      "onClick={() => { if (q !== '') return; setExpanded((prev) => ({ ...prev, [id]: !prev[id] })); }}",
    );
    expect(bllxTree).toContain('aria-disabled:cursor-not-allowed aria-disabled:opacity-50');
    expect(bllxTree).not.toContain('focus-visible:outline-[#003087] disabled:opacity-50');
    // Tên truy cập + aria-expanded theo dòng giữ nguyên, đích 44px giữ nguyên.
    expect(bllxTree).toContain("aria-label={`${isOpen ? 'Thu gọn' : 'Mở rộng'} loại");
    expect(bllxTree).toContain('min-h-[44px] min-w-[44px]');
    expect(bllxTree).toContain('focus-visible:outline-[#003087]');
  });
});

describe('MRQC r13 S3 a11y — phê duyệt/đăng xuất giữ focus, không gửi trùng', () => {
  it('Phê duyệt đơn đã chọn: aria-disabled khi chưa chọn/đang duyệt, gợi ý tới được', () => {
    expect(donXin).toContain('aria-disabled={approving || checked.size === 0 || undefined}');
    expect(donXin).toContain('aria-busy={approving || undefined}');
    expect(donXin).toContain('aria-describedby="mrqc-don-xin-approve-hint"');
    expect(donXin).toContain('id="mrqc-don-xin-approve-hint"');
    expect(donXin).not.toContain('disabled={checked.size === 0}');
    expect(donXin).not.toContain('loading={approving}');
    // Chặn gửi trùng bằng ref (aria-disabled không chặn bấm) + giữ
    // guard chưa chọn đơn; chữ trạng thái thay loading của AppButton.
    expect(donXin).toContain('if (approvingRef.current) return;');
    expect(donXin).toContain('if (!shbhlist) return;');
    expect(donXin).toContain("{approving ? 'Đang xử lý…' : `Phê duyệt đơn đã chọn (${checked.size})`}");
    expect(donXin).toContain("${approving || checked.size === 0 ? 'cursor-not-allowed opacity-50' : ''}");
  });

  it('Đăng xuất: aria-disabled + aria-busy khi đang xử lý, guard bấm đúp giữ nguyên', () => {
    expect(logout).toContain('aria-disabled={busy || undefined}');
    expect(logout).toContain('aria-busy={busy || undefined}');
    expect(logout).not.toContain('disabled={busy}');
    expect(logout).not.toContain('loading={busy}');
    expect(logout).toContain('if (busyRef.current) return;');
    expect(logout).toContain("{busy ? 'Đang xử lý…' : 'Đăng xuất'}");
    expect(logout).toContain("${busy ? 'cursor-not-allowed opacity-50' : ''}");
    // Lỗi vẫn hiện role=alert, điều hướng chỉ sau khi máy chủ xác nhận.
    expect(logout).toContain('role="alert"');
    expect(logout).toContain("router.push('/login')");
  });
});
