import { describe, expect, it } from 'vitest';
import { PARITY_ENDPOINTS, findParityEndpoint } from '@/lib/or-parity-allowlist';
import { normalizeGrid, parityEnvelope, stripSensitive } from '@/lib/or-api';

describe('dot-152 OR parity allowlist', () => {
  it('có endpoint lõi đơn/xếp/đăng ký/danh mục/mẫu phí', () => {
    for (const p of [
      '/api/OpApply/SubmitForm1',
      '/api/OpArrangement/submitForm',
      '/api/OpRegister/submitForm',
      '/api/OpRoom/GetPagintionList',
      '/api/SysChargeTemplate/ChargeTemplate_GetGridJson',
      '/api/ORPatient/ORPatList',
    ]) {
      expect(findParityEndpoint(p), p).toBeTruthy();
    }
  });

  it('không có endpoint cấm sinh mã duy nhất', () => {
    expect(PARITY_ENDPOINTS.some((e) => e.path.includes('GetNewFieldUniqueValue'))).toBe(false);
    expect(findParityEndpoint('/api/Common/GetNewFieldUniqueValueDB')).toBeUndefined();
  });

  it('đánh dấu ghi đúng các action submit/delete', () => {
    expect(findParityEndpoint('/api/OpApply/DeleteApply')?.write).toBe(true);
    expect(findParityEndpoint('/api/OpApply/GetPatGridList')?.write).toBeUndefined();
  });
});

describe('dot-152 OR parity envelope/strip', () => {
  it('envelope lấy OrganizeId/UserCode từ session, TokenType OR', () => {
    const env = parityEnvelope({ organizeId: 'org-1', userCode: '000000' }, 'tok', { keyword: 'a' });
    expect(env.OrganizeId).toBe('org-1');
    expect(env.UserCode).toBe('000000');
    expect(env.rygh).toBe('000000');
    expect(env.TokenType).toBe('OR');
    expect(env.Token).toBe('tok');
  });

  it('strip field nhạy cảm lồng nhau', () => {
    const out = stripSensitive({ xm: 'A', sfzh: 'x', rows: [{ cardno: 'y', zyh: '1' }] });
    expect(out).toEqual({ xm: 'A', rows: [{ zyh: '1' }] });
  });

  it('normalizeGrid giữ total/records gốc', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 9, page: 2, records: 9 })).toEqual({
      rows: [{ a: 1 }],
      total: 9,
      page: 2,
      records: 9,
    });
  });
});
