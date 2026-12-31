import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp Base Web', () => {
  it('mọi integration đều có kind hợp lệ + endpoint + cách mở khóa', () => {
    // Vòng 52 S1: đúng 3 tích hợp còn chặn thật (khớp danh sách
    // mã ở kiểm thử dot-2018 cuối tệp), không chỉ lớn hơn 0.
    expect(BLOCKED_INTEGRATIONS).toHaveLength(3);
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

  it('findBlocked tìm đúng integration Base Web chính', () => {
    expect(findBlocked('menu')).toBeUndefined(); // dot-2018: catalog prune, da co duong that
    expect(findBlocked('reg-apps')).toBeUndefined(); // dot-2018: catalog prune, da co duong that
    expect(findBlocked('sso-adopt')).toBeUndefined(); // dot-2018: catalog prune, da co duong that
    expect(findBlocked('visit-num')).toBeUndefined(); // dot-161: đã nối HOSP.API Home_GetVisitNum
    expect(findBlocked('clients-data')).toBeUndefined(); // dot-1999: gỡ BFF 503 chết, caller UI = 0 (action .NET vẫn BLOCKED-NO-API, xem ROUTE-INVENTORY #13)
    expect(findBlocked('master-data')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('unique-value')?.kind).toBe('HARD-BAN');
    expect(findBlocked('authcode')?.kind).toBe('HARD-BAN');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('268');
  });

  it('sinh giá trị duy nhất là HARD-BAN vì ghi DB Sett', () => {
    expect(findBlocked('unique-value')?.unlock).toContain('GHI vào cơ sở dữ liệu Sett');
  });

  it('dot-2018: catalog chan chi con muc con chan that, muc cu da prune', () => {
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['master-data', 'unique-value', 'authcode']);
    for (const id of ['menu', 'reg-apps', 'orgs', 'departments', 'users', 'user-info', 'sso-adopt']) expect(findBlocked(id), id).toBeUndefined();
  });
});
