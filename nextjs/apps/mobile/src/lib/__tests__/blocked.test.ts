import { BLOCKED_INTEGRATIONS, BLOCK_KIND_LABEL, getBlockedIntegration } from '../blocked';

describe('blocked integrations', () => {
  it('mọi mục đều có kind + endpoint + cách mở khóa (không mục trống)', () => {
    expect(BLOCKED_INTEGRATIONS.length).toBeGreaterThan(0);
    for (const item of BLOCKED_INTEGRATIONS) {
      expect(item.id).not.toBe('');
      expect(item.name).not.toBe('');
      expect(item.endpoint).not.toBe('');
      expect(item.unlock).not.toBe('');
      expect(Object.keys(BLOCK_KIND_LABEL)).toContain(item.kind);
    }
  });

  it('mục token mobile ghi rõ BLOCKED + chờ cấp mã truy cập di động, không lộ mã nội bộ', () => {
    const token = getBlockedIntegration('mobile-token');
    expect(token).toBeDefined();
    expect(token?.kind).toBe('BLOCKED-MOBILE-TOKEN');
    expect(token?.unlock).toMatch(/cấp mã truy cập cho ứng dụng di động/);
    expect(token?.unlock).not.toMatch(/F-API-01/);
  });

  it('id không tồn tại trả undefined (không bịa)', () => {
    expect(getBlockedIntegration('khong-co')).toBeUndefined();
  });
});
