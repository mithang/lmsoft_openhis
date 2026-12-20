import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp OR', () => {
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

  it('findBlocked tìm đúng integration OR chính', () => {
    // dot-162: đơn/lịch/sắp xếp/bệnh nhân mổ đã thật qua OR.API parity.
    expect(findBlocked('or-apply')).toBeUndefined();
    expect(findBlocked('or-arrange')).toBeUndefined();
    expect(findBlocked('or-patients')).toBeUndefined();
    expect(findBlocked('or-report')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('or-default')?.kind).toBe('HARD-BAN');
    // dot-2012: menu/orgs/departments/users/user-info đã prune (BFF nối thật).
    for (const id of ['menu', 'orgs', 'departments', 'users', 'user-info']) {
      expect(findBlocked(id), id).toBeUndefined();
    }
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['or-fee-report', 'or-report', 'or-default']);
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    // Home/Default .NET ghi KPI demo 8/12/2/6/268 — chỉ được nhắc tới trong
    // mục HARD-BAN để giải thích vì sao KHÔNG copy, và không được xuất hiện
    // như số liệu thật ở bất kỳ integration nào khác.
    const nonBan = BLOCKED_INTEGRATIONS.filter((b) => b.id !== 'or-default');
    const nonBanText = JSON.stringify(nonBan);
    expect(nonBanText).not.toContain('268');
    expect(nonBanText).not.toContain('8/12/2/6');
  });
});
