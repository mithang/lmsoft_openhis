import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp Base HOSP', () => {
  it('mọi integration đều có kind hợp lệ + endpoint + cách mở khóa', () => {
    expect(BLOCKED_INTEGRATIONS.length).toBeGreaterThan(0);
    for (const b of BLOCKED_INTEGRATIONS) {
      expect(['BLOCKED-JWT', 'BLOCKED-NO-API', 'HARD-BAN']).toContain(b.kind);
      expect(b.endpoint.length).toBeGreaterThan(0);
      expect(b.unlock.length).toBeGreaterThan(0);
    }
  });

  it('nhãn BLOCKED-JWT nêu rõ kiểm tra JWT dịch vụ/AuthCenter', () => {
    expect(blockKindLabel('BLOCKED-JWT')).toContain('BLOCKED-JWT');
    expect(blockKindLabel('BLOCKED-JWT')).toContain('JWT dịch vụ/AuthCenter');
    expect(blockKindLabel('BLOCKED-NO-API')).toContain('BLOCKED-NO-API');
    expect(blockKindLabel('HARD-BAN')).toContain('HARD-BAN');
  });

  it('giải thích BLOCKED-JWT nói rõ BFF không tự tạo token', () => {
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('không tự tạo token');
    expect(blockKindExplainer('BLOCKED-NO-API')).toContain('không ghi/đọc trực tiếp DB');
  });

  it('findBlocked tìm đúng integration Base HOSP chính', () => {
    expect(findBlocked('menu')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('reg-apps')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('sso-adopt')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('hosp-api-notice')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('visit-num')).toBeUndefined(); // dot-161: đã nối HOSP.API Home_GetVisitNum
    expect(findBlocked('clients-data')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('master-data')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('unique-value')?.kind).toBe('HARD-BAN');
    expect(findBlocked('authcode')?.kind).toBe('HARD-BAN');
    expect(findBlocked('yibao-upload')?.kind).toBe('HARD-BAN');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('268');
  });

  it('nhận phiên SSO ghi rõ Base HOSP CÓ action UALogin mint trực tiếp từ Redis', () => {
    expect(findBlocked('sso-adopt')?.unlock).toContain('UALogin');
    expect(findBlocked('sso-adopt')?.unlock).toContain('CÓ action UALogin');
    expect(findBlocked('sso-adopt')?.unlock).toContain('Redis');
  });

  it('sinh giá trị duy nhất là HARD-BAN vì ghi DB Sett', () => {
    expect(findBlocked('unique-value')?.unlock).toContain('GHI vào DB Sett');
  });

  it('menu HOSP là menu ĐỘNG theo vai trò (khác menu TĨNH của Base Web)', () => {
    expect(findBlocked('menu')?.unlock).toContain('menu ĐỘNG');
    expect(findBlocked('menu')?.endpoint).toContain('GetMenuListByTopOrg');
  });

  it('tải BHYT là HARD-BAN vì gọi API BHYT ngoài', () => {
    expect(findBlocked('yibao-upload')?.unlock).toContain('API BHYT');
  });

  it('danh mục quản trị ghi đúng 60 class controller, port .NET 5233', () => {
    expect(findBlocked('master-data')?.name).toContain('60 class');
    expect(findBlocked('master-data')?.endpoint).toContain('5233');
  });
});
