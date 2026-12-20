import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp CIS', () => {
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

  it('giải thích BLOCKED-JWT nói rõ BFF không tự tạo mã truy cập', () => {
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('không tự tạo mã truy cập');
    expect(blockKindExplainer('BLOCKED-NO-API')).toContain('không ghi/đọc trực tiếp cơ sở dữ liệu');
  });

  it('findBlocked tìm đúng integration CIS chính', () => {
    // dot-2008: entry ma đã nối thật bị prune khỏi catalog.
    expect(findBlocked('cis-patients')).toBeUndefined();
    expect(findBlocked('cis-encounter')).toBeUndefined();
    expect(findBlocked('orgs')).toBeUndefined();
    expect(findBlocked('departments')).toBeUndefined();
    expect(findBlocked('users')).toBeUndefined();
    expect(findBlocked('user-info')).toBeUndefined();
    // dot-2001: entry cis-sett + stub sett-query 503 đã gỡ (0 caller);
    // panel F-API-01 ở trang chủ / hàng đợi giữ nguyên, không qua bảng này.
    expect(findBlocked('cis-sett')).toBeUndefined();
    expect(findBlocked('cis-api')).toBeUndefined();
    expect(findBlocked('cis-default')?.kind).toBe('HARD-BAN');
    expect(findBlocked('cis-unique')?.kind).toBe('HARD-BAN');
    expect(findBlocked('menu')).toBeUndefined();
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production', () => {
    // Không số KPI demo, không số khám / bệnh nhân / đơn thuốc giả ở bất kỳ integration nào.
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('8/12/2/6');
    expect(text).not.toContain('268');
  });
});
