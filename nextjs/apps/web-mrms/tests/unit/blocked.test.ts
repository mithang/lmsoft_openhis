import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp MRMS', () => {
  it('mọi integration đều có kind hợp lệ + endpoint + cách mở khóa', () => {
    expect(BLOCKED_INTEGRATIONS.length).toBeGreaterThan(0);
    for (const b of BLOCKED_INTEGRATIONS) {
      expect(['BLOCKED-JWT', 'BLOCKED-NO-API', 'HARD-BAN']).toContain(b.kind);
      expect(b.endpoint.length).toBeGreaterThan(0);
      expect(b.unlock.length).toBeGreaterThan(0);
    }
  });

  it('nhãn BLOCKED-JWT nêu rõ kiểm tra JWT dịch vụ/AuthCenter', () => {
    expect(blockKindLabel('BLOCKED-JWT')).toContain('Chưa kết nối được');
    expect(blockKindLabel('BLOCKED-JWT')).not.toContain('BLOCKED-JWT');
    expect(blockKindLabel('BLOCKED-JWT')).toContain('JWT dịch vụ/AuthCenter');
    expect(blockKindLabel('BLOCKED-NO-API')).not.toContain('BLOCKED-NO-API');
    expect(blockKindLabel('HARD-BAN')).toContain('Không hỗ trợ');
  });

  it('giải thích BLOCKED-JWT nói rõ JWT dịch vụ His.NextJS đã nối dot-160', () => {
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('JWT dịch vụ His.NextJS');
    expect(blockKindExplainer('BLOCKED-NO-API')).toContain('không ghi/đọc trực tiếp DB');
  });

  it('findBlocked tìm đúng integration MRMS chính', () => {
    expect(findBlocked('menu')?.kind).toBe('BLOCKED-JWT');
    // dot-162: module/nhật ký/vai trò đã nối thật; SysConfig MRMS.API dot-160.
    expect(findBlocked('mrms-api')).toBeUndefined();
    expect(findBlocked('mrms-mainrecord')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('mrms-export')?.kind).toBe('HARD-BAN');
    expect(findBlocked('dcsoft')?.kind).toBe('HARD-BAN');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('268');
  });
});
