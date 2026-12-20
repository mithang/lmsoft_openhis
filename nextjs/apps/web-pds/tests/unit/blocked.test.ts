import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp PDS', () => {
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

  it('findBlocked tìm đúng integration PDS chính', () => {
    // dot-162: tồn kho/kiểm kê/mua/nhập/phát nội trú đã thật qua parity.
    expect(findBlocked('pds-stock')).toBeUndefined();
    expect(findBlocked('pds-inventory')).toBeUndefined();
    expect(findBlocked('pds-expiry')).toBeUndefined();
    expect(findBlocked('pds-dispense-out')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('pds-dispense-out')?.endpoint.length).toBeGreaterThan(0);
    expect(findBlocked('pds-testprint')?.kind).toBe('HARD-BAN');
    // dot-2009: entry ma menu/orgs/users đã prune.
    expect(findBlocked('menu')).toBeUndefined();
    expect(findBlocked('orgs')).toBeUndefined();
    expect(findBlocked('users')).toBeUndefined();
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production', () => {
    // Không số KPI demo, không số tồn kho / đơn thuốc giả ở bất kỳ integration nào.
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('8/12/2/6');
    expect(text).not.toContain('268');
  });
});
