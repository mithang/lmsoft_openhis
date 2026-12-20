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

  it('findBlocked tìm đúng integration MRMS chính', () => {
    // dot-162: module/nhật ký/vai trò đã nối thật; SysConfig MRMS.API dot-160.
    expect(findBlocked('mrms-api')).toBeUndefined();
    // dot-2004 prune: mục đã nối thật không còn nằm trong catalog blocked.
    for (const id of [
      'menu', 'orgs', 'departments', 'users', 'user-info',
      'mrms-mainrecord', 'mrms-receive', 'mrms-dict', 'mrms-common', 'mrms-history',
    ]) {
      expect(findBlocked(id), id).toBeUndefined();
    }
    // Chỉ giữ mục còn chặn thật: mẫu in report-server + 3 HARD-BAN.
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual([
      'mrms-report-server', 'mrms-export', 'dcsoft', 'home-default',
    ]);
    expect(findBlocked('mrms-report-server')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('mrms-report-server')?.name).toContain('Mẫu in');
    expect(findBlocked('mrms-export')?.kind).toBe('HARD-BAN');
    expect(findBlocked('dcsoft')?.kind).toBe('HARD-BAN');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('268');
  });
});
