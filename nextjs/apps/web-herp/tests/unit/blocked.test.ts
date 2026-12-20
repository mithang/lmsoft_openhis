import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp Herp', () => {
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
    expect(blockKindLabel('HARD-BAN')).toContain('Không làm được');
  });

  it('giải thích BLOCKED-JWT nói rõ BFF không tự tạo mã truy cập', () => {
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('không tự tạo mã truy cập');
    expect(blockKindExplainer('BLOCKED-NO-API')).toContain('hệ thống Herp Web gốc');
  });

  it('findBlocked tìm đúng integration Herp chính', () => {
    // dot-162: kho/mua hàng đã thật qua Herp.API parity (dot-146).
    expect(findBlocked('herp-stock')).toBeUndefined();
    expect(findBlocked('herp-purchase')).toBeUndefined();
    expect(findBlocked('herp-storage')).toBeUndefined();
    expect(findBlocked('herp-system-admin')).toBeUndefined(); // dot-163: SysConfig/SysLog/SysRole đã thật qua Herp.API Default/*
    expect(findBlocked('herp-report')?.kind).toBe('HARD-BAN');
    expect(findBlocked('menu')).toBeUndefined(); // dot-2016: catalog prune, da co duong that
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production', () => {
    // Không số liệu kho/tiền giả nào được hardcode trong mô tả chặn.
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('268');
  });

  it('dot-2016: catalog chan chi con muc con chan that, muc cu da prune', () => {
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['herp-report']);
    for (const id of ['menu', 'orgs', 'departments', 'users', 'user-info']) expect(findBlocked(id), id).toBeUndefined();
  });
});
