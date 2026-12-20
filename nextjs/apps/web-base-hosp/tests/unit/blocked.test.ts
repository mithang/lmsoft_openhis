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

  it('findBlocked tìm đúng integration Base HOSP chính', () => {
    expect(findBlocked('menu')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('reg-apps')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('sso-adopt')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('hosp-api-notice')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('visit-num')).toBeUndefined(); // dot-161: đã nối HOSP.API Home_GetVisitNum
    expect(findBlocked('clients-data')).toBeUndefined(); // dot-1998: route 503 chet /api/clients-data da xoa (khong caller)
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

  it('nhận phiên SSO ghi rõ Đăng nhập một lần đã chạy thật 11/11 cổng', () => {
    expect(findBlocked('sso-adopt')?.unlock).toContain('Đăng nhập một lần');
    expect(findBlocked('sso-adopt')?.unlock).toContain('Đăng nhập một lần đã chạy thật 11/11');
  });

  it('sinh giá trị duy nhất là HARD-BAN vì ghi DB Sett', () => {
    expect(findBlocked('unique-value')?.unlock).toContain('GHI vào cơ sở dữ liệu Sett');
  });

  it('menu HOSP là menu động theo vai trò (khác menu cố định của Base Web)', () => {
    expect(findBlocked('menu')?.unlock).toContain('menu động');
    expect(findBlocked('menu')?.endpoint.length).toBeGreaterThan(0);
  });

  it('tải BHYT là HARD-BAN vì gọi API BHYT ngoài', () => {
    expect(findBlocked('yibao-upload')?.unlock).toContain('API BHYT');
  });

  it('danh mục quản trị ghi đúng 60 class controller, port .NET 5233', () => {
    expect(findBlocked('master-data')?.name).toContain('60 nhóm nghiệp vụ'); // dot-1994: ten hien thi Viet hoa, comment nguon van 60 class
    expect(findBlocked('master-data')?.endpoint.length).toBeGreaterThan(0);
  });
});
