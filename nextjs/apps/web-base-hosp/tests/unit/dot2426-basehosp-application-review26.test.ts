import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  AUTH_ALL_CONFIRM,
  AUTH_CANCEL_ALL_CONFIRM,
  buildAuthAllPayload,
  canSaveAuthOrganize,
} from '@/app/to-chuc/ung-dung/ApplicationOrganizeAuth';

/**
 * dot-2426 (review vòng 26, Application Tier A: A008/A009/A012/A014):
 * Gốc Areas/Sys Application/Organizes.cshtml: nút "Ủy quyền tất cả" /
 * "Hủy tất cả" nằm TRONG modal Organizes của ứng dụng đã chọn và đều
 * qua $.modalConfirm("Ủy quyền cho tất cả cơ sở" / "Hủy tất cả ủy
 * quyền") trước POST AuthAllOrganize/AuthCancelAllOrganize; domain
 * AuthCancelAllOrganize xóa sạch Sys_OrganizeApplication của ứng
 * dụng, AuthAllOrganize thay bằng wildcard '*'.
 * Next trước vòng 26: hai action là rowAction ở bảng CRUD phía dưới
 * KHÔNG confirm (một click nhầm thu sạch ủy quyền), và checkbox
 * ApplicationOrganizeAuth phía trên không nạp lại sau khi cấp/thu tất
 * cả ở bảng dưới — lưu danh sách tích cũ sẽ revert lặng lẽ wildcard/
 * trạng thái mới (UpdateAuthOrganizeList replace toàn bộ).
 * Fix: đưa hai nút vào đúng khối Ủy quyền cơ sở (như modal gốc) kèm
 * confirm nguyên văn, sau ghi nạp lại checkbox; bỏ rowAction trùng ở
 * CRUD; khóa lưu khi danh sách cơ sở chưa nạp thành công cho đúng
 * ứng dụng đang chọn (tránh lưu stale/rỗng sau lỗi nạp).
 * Test thuần + đọc source — không login, không ghi DB thật.
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2426 A008/A009 confirm + payload AuthAll/AuthCancelAll', () => {
  it('confirm nguyên văn modal gốc Organizes.cshtml', () => {
    expect(AUTH_ALL_CONFIRM).toBe('Ủy quyền cho tất cả cơ sở');
    expect(AUTH_CANCEL_ALL_CONFIRM).toBe('Hủy tất cả ủy quyền');
  });

  it('payload đúng action/keyValue, thiếu ứng dụng -> null không POST', () => {
    expect(buildAuthAllPayload(' app-1 ', true)).toEqual({
      action: 'Application_AuthAllOrganize',
      keyValue: 'app-1',
    });
    expect(buildAuthAllPayload('app-1', false)).toEqual({
      action: 'Application_AuthCancelAllOrganize',
      keyValue: 'app-1',
    });
    expect(buildAuthAllPayload('', true)).toBeNull();
    expect(buildAuthAllPayload('   ', false)).toBeNull();
  });
});

describe('dot-2426 A012/A014 khóa lưu khi chưa nạp xong cơ sở của ứng dụng chọn', () => {
  const base = {
    appId: 'app-1',
    loadedAppId: 'app-1',
    loadingOrgs: false,
    saving: false,
    checkedCount: 2,
  };
  it('đã nạp đúng ứng dụng + có tích -> lưu được', () => {
    expect(canSaveAuthOrganize(base)).toBe(true);
  });
  it('chưa nạp / nạp của ứng dụng khác / đang nạp / đang lưu / chưa tích -> khóa', () => {
    expect(canSaveAuthOrganize({ ...base, loadedAppId: '' })).toBe(false);
    expect(canSaveAuthOrganize({ ...base, loadedAppId: 'app-2' })).toBe(false);
    expect(canSaveAuthOrganize({ ...base, loadingOrgs: true })).toBe(false);
    expect(canSaveAuthOrganize({ ...base, saving: true })).toBe(false);
    expect(canSaveAuthOrganize({ ...base, checkedCount: 0 })).toBe(false);
    expect(canSaveAuthOrganize({ ...base, appId: '' })).toBe(false);
  });
});

describe('dot-2426 wiring trang ứng dụng', () => {
  it('CRUD không còn rowAction cấp/thu tất cả không confirm; khối ủy quyền có confirm + nạp lại', () => {
    const page = readApp('src/app/to-chuc/ung-dung/page.tsx');
    expect(page).not.toContain("action: 'Application_AuthAllOrganize'");
    expect(page).not.toContain("action: 'Application_AuthCancelAllOrganize'");
    const client = readApp('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');
    expect(client).toContain('window.confirm(AUTH_ALL_CONFIRM)');
    expect(client).toContain('window.confirm(AUTH_CANCEL_ALL_CONFIRM)');
    expect(client).toContain('Ủy quyền tất cả');
    expect(client).toContain('Hủy tất cả');
  });
});
