import { describe, expect, it } from 'vitest';
import {
  BLOCKED_INTEGRATIONS,
  COMPLETED_INTEGRATIONS,
  STOPPED_INTEGRATIONS,
  blockKindExplainer,
  blockKindLabel,
  findBlocked,
  findCompleted,
  findStopped,
} from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp MRQC', () => {
  it('mọi integration đều có kind hợp lệ + endpoint + cách mở khóa', () => {
    expect(BLOCKED_INTEGRATIONS.length).toBeGreaterThan(0);
    for (const b of BLOCKED_INTEGRATIONS) {
      expect(['BLOCKED-JWT', 'BLOCKED-NO-API', 'HARD-BAN', 'BLOCKED-NO-DATA']).toContain(b.kind);
      expect(b.endpoint.length).toBeGreaterThan(0);
      expect(b.unlock.length).toBeGreaterThan(0);
    }
  });

  it('nhãn BLOCKED-JWT nêu rõ kiểm tra quyền truy cập của hệ thống (dot-1457)', () => {
    expect(blockKindLabel('BLOCKED-JWT')).toContain('Chưa kết nối được');
    expect(blockKindLabel('BLOCKED-JWT')).not.toContain('BLOCKED-JWT');
    expect(blockKindLabel('BLOCKED-JWT')).toContain('quyền truy cập của hệ thống');
    expect(blockKindLabel('BLOCKED-JWT')).not.toContain('mã truy cập');
    expect(blockKindLabel('BLOCKED-NO-API')).not.toContain('BLOCKED-NO-API');
    expect(blockKindLabel('BLOCKED-NO-DATA')).not.toContain('BLOCKED-NO-DATA');
    expect(blockKindLabel('HARD-BAN')).toContain('Không hỗ trợ');
  });

  it('nhãn BLOCKED-NO-DATA nói rõ demo chưa có dữ liệu', () => {
    expect(blockKindExplainer('BLOCKED-NO-DATA')).toContain('đang rỗng');
    expect(findBlocked('qc-messages')).toBeUndefined();
    expect(findCompleted('qc-messages')?.endpoint.length).toBeGreaterThan(0);
    // dot-2003: mrqc-score đã prune khỏi catalog chặn (không còn mục BLOCKED-NO-DATA).
    expect(findBlocked('mrqc-score')).toBeUndefined();
  });

  it('giải thích BLOCKED-JWT nói rõ đã kết nối bằng quyền truy cập của hệ thống (dot-1457)', () => {
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('cần quyền truy cập của hệ thống');
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('đã kết nối bằng quyền này');
    expect(blockKindExplainer('BLOCKED-JWT')).not.toContain('mã truy cập');
    expect(blockKindExplainer('BLOCKED-NO-API')).toContain('không ghi/đọc trực tiếp cơ sở dữ liệu');
  });

  it('findBlocked tìm đúng integration QC chính', () => {
    expect(findBlocked('qc-patients')).toBeUndefined();
    expect(findCompleted('qc-patients')?.endpoint.length).toBeGreaterThan(0);
    expect(findBlocked('qc-score')).toBeUndefined();
    expect(findCompleted('qc-score')?.endpoint.length).toBeGreaterThan(0);
    expect(findBlocked('dcsoft')?.kind).toBe('HARD-BAN');
    expect(findBlocked('mrqc-full-preview')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('dot-2003: catalog chặn chỉ còn mrqc-full-preview + dcsoft, 6 mục cũ đã prune', () => {
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['mrqc-full-preview', 'dcsoft']);
    for (const id of ['menu', 'orgs', 'departments', 'users', 'user-info', 'mrqc-score']) {
      expect(findBlocked(id), id).toBeUndefined();
    }
    // DRG giữ nguyên ở completed/stopped.
    expect(findCompleted('drg-group')).toBeDefined();
    expect(findCompleted('drg-group-list')).toBeDefined();
    expect(findStopped('drg-group-xls')).toBeDefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('268');
  });

  it('dot-86 #90: 2 endpoint nhóm DRG DONE + DrgGroupByXls DỪNG (file upload thật)', () => {
    expect(findCompleted('drg-group')?.endpoint.length).toBeGreaterThan(0);
    expect(findCompleted('drg-group-list')?.endpoint.length).toBeGreaterThan(0);
    expect(COMPLETED_INTEGRATIONS).toHaveLength(8);
    expect(findStopped('drg-group-xls')?.endpoint.length).toBeGreaterThan(0);
    expect(STOPPED_INTEGRATIONS).toHaveLength(1);
    expect(findCompleted('drg-group-xls')).toBeUndefined();
  });
});
