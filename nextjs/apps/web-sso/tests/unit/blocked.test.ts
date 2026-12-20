import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp SSO', () => {
  it('mọi integration đều có kind hợp lệ + endpoint + cách mở khóa', () => {
    expect(BLOCKED_INTEGRATIONS.length).toBeGreaterThan(0);
    for (const b of BLOCKED_INTEGRATIONS) {
      expect(['BLOCKED-JWT', 'BLOCKED-NO-API', 'HARD-BAN']).toContain(b.kind);
      expect(b.endpoint.length).toBeGreaterThan(0);
      expect(b.unlock.length).toBeGreaterThan(0);
    }
  });

  it('nhãn BLOCKED-JWT nêu rõ kiểm tra mã truy cập dịch vụ', () => {
    expect(blockKindLabel('BLOCKED-JWT')).toContain('Chưa kết nối được');
    expect(blockKindLabel('BLOCKED-JWT')).not.toContain('BLOCKED-JWT');
    expect(blockKindLabel('BLOCKED-JWT')).toContain('mã truy cập dịch vụ');
    expect(blockKindLabel('BLOCKED-NO-API')).not.toContain('BLOCKED-NO-API');
    expect(blockKindLabel('HARD-BAN')).toContain('Không hỗ trợ');
  });

  it('giải thích BLOCKED-JWT nói rõ mã truy cập dịch vụ đã nối dot-160', () => {
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('mã truy cập dịch vụ');
    expect(blockKindExplainer('BLOCKED-NO-API')).toContain('không ghi/đọc trực tiếp cơ sở dữ liệu');
  });

  it('findBlocked tìm đúng integration SSO chính', () => {
    expect(findBlocked('reg-apps')).toBeUndefined(); // dot-53 #58: GetRegAppList đã mở khóa bằng JWT theo user thật
    expect(findBlocked('app-menu')).toBeUndefined(); // dot-162: /sso-index nối GetMenuList + GetRegAppList thật
    expect(findBlocked('clients-data')).toBeUndefined(); // dot-2000: gỡ BFF 503 chết, không consumer; action .NET vẫn BLOCKED-NO-API ở ROUTE-INVENTORY #17/#18
    expect(findBlocked('sso-adopt')).toBeUndefined(); // dot-2019: catalog prune, da co duong that
    expect(findBlocked('shortcut-menu')).toBeUndefined(); // dot-2019: catalog prune, da co duong that
    expect(findBlocked('roles')).toBeUndefined(); // dot-2019: catalog prune, da co duong that
    expect(findBlocked('authcode')?.kind).toBe('HARD-BAN');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('268');
  });

  it('dot-2019: catalog chan chi con muc con chan that, muc cu da prune', () => {
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['authcode']);
    for (const id of ['menu', 'orgs', 'departments', 'users', 'user-info', 'sso-adopt', 'shortcut-menu', 'duty-stats', 'roles', 'sys-users', 'notices', 'sys-module']) expect(findBlocked(id), id).toBeUndefined();
  });
});
