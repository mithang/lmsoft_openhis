import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2623 (review108 X-21 a11y residual, slice3): tiếp dot-2614
 * BaseCrudClient + dot-2617/2620 form riêng. Audit tại base 2159d46b4,
 * phạm vi disjoint slice1 (views-fields) / slice2 (validation-audit):
 * chỉ component dùng chung ngoài BaseCrudClient + client riêng ít dùng.
 * NoticeSendForm (components/), PermissionTreeClient, DeptWardClient
 * (residual ghi rõ ở dot-2620) đều khóa nút gửi/lưu khi ô bắt buộc
 * trống/chưa chọn — người dùng bàn phím/screen reader không bấm được
 * để biết thiếu gì, ô không aria-invalid/describedby lỗi inline,
 * select bắt buộc chưa required/aria-required chương trình
 * (WCAG 2.2 AA 3.3.1/3.3.2/1.3.1).
 *
 * Nghiên cứu app tương tự: GOV.UK/NHS design system (không khóa nút
 * gửi vì thiếu dữ liệu — bấm gửi thì hiện lỗi inline cạnh ô +
 * aria-describedby trỏ hint+lỗi + focus ô sai đầu tiên) + tiền lệ
 * BaseCrudClient dot-2614 / form riêng dot-2617/2620. Senior UI/UX tự
 * approve: nút chỉ khóa khi đang gửi/đang tải danh sách chọn; validate
 * chặn trước mọi POST (fail-closed giữ nguyên: cây quyền/khu bệnh
 * chưa tải thành công vẫn không lưu), banner giữ nguyên, lỗi máy chủ
 * không gắn ô cụ thể, xóa lỗi khi sửa ô. Residual: form riêng khác
 * (ReportClient/ProjectMxClient…), Shell aside region (parent), live
 * desktop/mobile + screen reader thật thuộc web-checker — X-21 giữ
 * PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const notice = read('src/components/NoticeSendForm.tsx');
const permission = read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
const deptWard = read('src/app/to-chuc/khoa-phong/DeptWardClient.tsx');
const matrix = read('docs/a11y-responsive-matrix.md');

const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('dot-2623 X-21 form riêng tiếp: lỗi từng ô + focus, không khóa nút vì trống', () => {
  it('NoticeSendForm: validate người nhận/nội dung qua failField + focus, chặn trước POST', () => {
    expect(notice).toContain("failField('notice-recipients', 'Vui lòng nhập mã người nhận.')");
    expect(notice).toContain("failField('notice-message', 'Vui lòng nhập nội dung thông báo.')");
    expect(notice).toContain('id="notice-recipients"');
    expect(notice).toContain('id="notice-message"');
    expect(notice).toContain('htmlFor="notice-recipients"');
    expect(notice).toContain('htmlFor="notice-message"');
    expect(count(notice, 'aria-invalid={fieldError?.id ===')).toBe(2);
    expect(notice).toContain('id="notice-recipients-error"');
    expect(notice).toContain('id="notice-message-error"');
    expect(notice).toContain('notice-recipients-hint');
    expect(notice).toContain('notice-message-count');
    expect(notice).toContain('requestAnimationFrame');
    expect(notice).toContain('clearFieldError(');
    // Nút gửi không còn khóa vì ô trống; chỉ khóa khi đang gửi.
    expect(notice).toContain('disabled={busy}');
    expect(notice).not.toContain('disabled={busy || !user.trim() || !message.trim()}');
  });

  it('PermissionTreeClient: chưa chọn vai trò gắn lỗi select + focus + required', () => {
    expect(permission).toContain("failRole('Vui lòng chọn vai trò trước khi lưu phân quyền.')");
    expect(permission).toContain('aria-invalid={roleError}');
    expect(permission).toContain("aria-describedby={roleError ? 'permission-role-error' : undefined}");
    expect(permission).toContain('id="permission-role-error"');
    expect(permission).toContain('aria-required="true"');
    expect(permission).toContain('requestAnimationFrame');
    expect(permission).toContain('setRoleError(false)');
    // Nút lưu chỉ khóa khi đang lưu/đang tải vai trò, không khóa vì chưa chọn/chưa tải cây.
    expect(permission).toContain('disabled={saving || loadingRoles}');
    expect(permission).not.toContain("disabled={!roleId || saving || loadState.status !== 'loaded'}");
    // Fail-closed giữ nguyên: cây chưa loaded vẫn chặn POST bằng banner cũ.
    expect(permission).toContain(
      "setError('Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.')",
    );
  });

  it('DeptWardClient: chưa chọn khoa gắn lỗi select + focus + required', () => {
    expect(deptWard).toContain(
      "failDept('Vui lòng chọn khoa / phòng trước khi lưu liên kết khu bệnh.')",
    );
    expect(deptWard).toContain('aria-invalid={deptFieldError}');
    expect(deptWard).toContain(
      "aria-describedby={deptFieldError ? 'dept-ward-dept-error' : undefined}",
    );
    expect(deptWard).toContain('id="dept-ward-dept-error"');
    expect(deptWard).toContain('aria-required="true"');
    expect(deptWard).toContain('requestAnimationFrame');
    expect(deptWard).toContain('setDeptFieldError(false)');
    expect(deptWard).toContain('disabled={saving || depts === null}');
    expect(deptWard).not.toContain('disabled={!canSave}');
  });

  it('DeptWardClient: chưa tải khu bệnh vẫn fail-closed + thông báo có role', () => {
    expect(deptWard).toContain('if (ward.kind !== \'loaded\' || !canSave)');
    expect(deptWard).toContain('role="alert" className="text-red-700"');
    // Mẫu 3: thông báo thành công chữ xanh biển đậm/slate trên
    // trắng, không còn xanh lá; lỗi vẫn đỏ (ngoại lệ ngữ nghĩa).
    expect(deptWard).toMatch(
      /role="status" className="text-(?:\[#003087\]|slate-\d+)"/,
    );
    expect(deptWard).not.toMatch(/\b(?:bg|text|border|ring)-(?:green|emerald|amber)-\d/);
  });

  it('ma trận a11y ghi dot-2623 + residual còn lại', () => {
    expect(matrix).toContain('dot-2623 (review108 slice3');
    expect(matrix).toContain('ReportClient/ProjectMxClient');
    expect(matrix).toContain('Shell aside');
  });
});
