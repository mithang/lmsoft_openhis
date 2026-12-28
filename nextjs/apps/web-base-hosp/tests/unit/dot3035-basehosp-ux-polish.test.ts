import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3035 (slice UX polish): primitive trạng thái lưới/biểu mẫu
 * theo admin HIS (Epic/Oracle Health) + NHS/GOV.UK, senior tự
 * approve ghi ở đầu src/components/DataStates.tsx. Chỉ trình bày:
 * không đổi nghiệp vụ/API/route, giữ testid/44px/tiếng Việt có dấu.
 */
const root = resolve(__dirname, '../..');
const src = (p: string) => readFileSync(resolve(root, p), 'utf8');

describe('dot-3035 primitive DataStates', () => {
  const s = src('src/components/DataStates.tsx');
  it('đủ empty/loading/error + tóm tắt lỗi form, role đúng', () => {
    for (const name of ['GridLoadingState', 'GridErrorState', 'GridEmptyState', 'FormErrorSummary']) {
      expect(s).toContain(`export function ${name}`);
    }
    expect(s).toContain('role="status"');
    expect(s).toContain('role="alert"');
    expect(s).toContain('aria-busy="true"');
    expect(s).toContain('his-skeleton');
  });
  it('lỗi phân biệt với rỗng, có bước tiếp theo, không nút giả', () => {
    expect(s).toContain('không phải danh sách trống');
    expect(s).toContain('onRetry ?');
    expect(s).toContain('Thử lại');
    expect(s).not.toContain('fetch(');
  });
  it('tóm tắt lỗi liên kết tới ô sai, vùng bấm 44px, tiếng Việt có dấu', () => {
    expect(s).toContain('Có lỗi cần sửa');
    expect(s).toContain('href={`#${e.fieldId}`}');
    expect(s).toContain('min-h-[44px]');
    expect(s).toContain('Đang tải dữ liệu…');
  });
});

describe('dot-3035 áp dụng vào lưới/form thật, giữ testid cũ', () => {
  it('Orgs/SystemApps: loading khung xương + lỗi có hướng xử lý', () => {
    const orgs = src('src/components/OrgsClient.tsx');
    expect(orgs).toContain('data-testid="orgs-loading"');
    expect(orgs).toContain('data-testid="orgs-error"');
    expect(orgs).toContain('GridLoadingState');
    expect(orgs).toContain('Không tải được danh sách cơ sở y tế');
    const apps = src('src/components/SystemAppsClient.tsx');
    expect(apps).toContain('data-testid="apps-loading"');
    expect(apps).toContain('data-testid="apps-error"');
    expect(apps).toContain('Không tải được danh sách ứng dụng hệ thống');
  });
  it('DutyDoctors rỗng thật dùng GridEmptyState, giữ ghi chú trung thực', () => {
    const d = src('src/components/DutyDoctors.tsx');
    expect(d).toContain('data-testid="duty-doctors-empty"');
    expect(d).toContain('GridEmptyState');
    expect(d).toContain('Chưa có bác sĩ ngoại trú nào cho chức vụ này');
    expect(d).toContain('không phải lỗi tải dữ liệu');
  });
  it('LoginForm: lỗi ô có tóm tắt liên kết, lỗi máy chủ giữ AppAlert', () => {
    const login = src('src/components/LoginForm.tsx');
    expect(login).toContain('FormErrorSummary');
    expect(login).toContain('Đăng nhập thất bại');
    expect(login).toContain('id="login-username-error"');
  });
  it('không đổi API/route ở các file đã sửa', () => {
    expect(src('src/components/OrgsClient.tsx')).toContain("fetch('/api/co-so')");
    expect(src('src/components/SystemAppsClient.tsx')).toContain("fetch('/api/applications')");
    expect(src('src/components/LoginForm.tsx')).toContain("fetch('/api/auth/login'");
  });
});

describe('dot-3035 globals: trạng thái/bảng/form/dialog', () => {
  const css = src('src/app/globals.css');
  it('có lớp his-state/his-error-summary và dialog', () => {
    for (const cls of ['.his-state', '.his-state-empty', '.his-state-error', '.his-error-summary', 'dialog::backdrop']) {
      expect(css).toContain(cls);
    }
  });
  it('bảng zebra + focus-within, form aria-invalid/disabled', () => {
    expect(css).toContain('tbody tr:nth-child(even)');
    expect(css).toContain('tbody tr:focus-within');
    expect(css).toContain("input[aria-invalid='true']");
    expect(css).toContain('cursor: not-allowed');
  });
  it('giữ sàn 44px, focus-visible, reduced-motion, in ấn', () => {
    expect(css).toContain('min-height: 44px');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toContain('@media print');
  });
});
