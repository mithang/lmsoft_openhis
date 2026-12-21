import { describe, expect, it } from 'vitest';
import {
  buildHerpEnvelope,
  formatHerpTimestamp,
  herpTokenCacheValid,
  identityFromOperator,
  isHerpTokenInvalidError,
  HerpPagedSchema,
} from '@/lib/herp-api';
import { HERP_READ_ACTIONS, HERP_WRITE_ACTIONS, sanitizeHerpPayload } from '@/lib/herp-actions';

const identity = {
  userCode: '000000', rygh: '000000', userName: 'Quản trị', deptCode: '', deptName: '',
  staffId: '', warehouseId: '',
};

describe('herp-api dot-146', () => {
  it('envelope: payload không ghi đè được identity/OrganizeId/Token', () => {
    const env = buildHerpEnvelope(
      { keyWord: 'gạc', OrganizeId: 'fake', userCode: 'hacker', Token: 'x' },
      'tok', identity, 'org-1', new Date(Date.UTC(2026, 11, 15, 15, 0, 0)), // 22:00 giờ VN
    );
    expect(env.OrganizeId).toBe('org-1');
    expect(env.userCode).toBe('000000');
    expect(env.Token).toBe('tok');
    expect(env.TokenType).toBe('Herp');
    expect(env.keyWord).toBe('gạc');
    expect(env.Timestamp).toBe('2026-12-15T22:00:00');
  });

  it('timestamp + token cache + nhận diện lỗi token', () => {
    expect(formatHerpTimestamp(new Date(Date.UTC(2026, 0, 1, 20, 4, 5)))).toBe('2026-01-02T03:04:05'); // giờ VN
    expect(herpTokenCacheValid(0, 10 * 60 * 1000)).toBe(true);
    expect(herpTokenCacheValid(0, 30 * 1000)).toBe(false);
    expect(isHerpTokenInvalidError(new Error('Token không hợp lệ hoặc đã hết hạn'))).toBe(true);
    expect(isHerpTokenInvalidError(new Error('Không tìm thấy vật tư'))).toBe(false);
  });

  it('identity từ operator, thiếu trường để rỗng không bịa', () => {
    const id = identityFromOperator({ userCode: '000000', userName: 'QT' } as never);
    expect(id.userCode).toBe('000000');
    expect(id.warehouseId).toBe('');
  });

  it('paged schema: mảng thuần fail-closed, object phân trang giữ nguyên (dot-2207)', () => {
    expect(HerpPagedSchema.safeParse([{ a: 1 }]).success).toBe(false);
    const p = HerpPagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 99 });
    expect(p).toMatchObject({ total: 5, page: 2, records: 99 });
  });
});

describe('herp-actions allowlist dot-146', () => {
  it('đủ nhóm chức năng đọc/ghi, không trùng tên đọc-ghi', () => {
    expect(Object.keys(HERP_READ_ACTIONS).length).toBeGreaterThan(80);
    expect(Object.keys(HERP_WRITE_ACTIONS).length).toBeGreaterThan(50);
    for (const a of Object.keys(HERP_WRITE_ACTIONS)) {
      expect(HERP_READ_ACTIONS[a]).toBeUndefined();
    }
    for (const a of ['ProductList', 'WarehouseStorage', 'PurchaseGrid', 'DepartmentQuery']) {
      expect(HERP_READ_ACTIONS[a]).toBeDefined();
    }
    for (const a of ['ProductSubmit', 'SaveInStorage', 'ReceiptApproval', 'SubmitPurchase']) {
      expect(HERP_WRITE_ACTIONS[a]).toBeDefined();
    }
  });

  it('sanitize bỏ trường identity/envelope và ngày rỗng', () => {
    const out = sanitizeHerpPayload({
      keyWord: 'x', OrganizeId: 'fake', userCode: 'hacker', Token: 't',
      kssj: '', jssj: '2026-12-15', page: 1,
      entity: { name: 'a', OrganizeId: 'fake2', userCode: 'hacker2' },
      items: [{ name: 'b', OrganizeId: 'fake3' }],
    });
    expect(out).toEqual({
      keyWord: 'x', jssj: '2026-12-15', page: 1,
      entity: { name: 'a' }, items: [{ name: 'b' }],
    });
  });
});
