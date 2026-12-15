import { afterEach, describe, expect, it } from 'vitest';
import {
  EMR_APP_ID, EMR_TOKEN_CACHE_MS, EMR_TOKEN_TYPE, EmrAckSchema, EmrContentSchema,
  EmrPagedSchema, buildEmrEnvelope, emrTokenCacheValid, formatEmrTimestamp,
  identityFromOperator,
} from '@/lib/emr-api';
import { emrApiUrl } from '@/lib/env';

describe('dot-145 — emr-api envelope/identity/token', () => {
  const identity = {
    userCode: '000000', rygh: '000000', userName: 'Quản trị',
    deptCode: 'KS01', deptName: 'Khoa Nội', staffId: 'staff-1',
  };

  it('envelope có AppId + TokenType=EMR + identity từ session', () => {
    const env = buildEmrEnvelope({ zyh: '01000' }, 'tok-1', identity, 'org-1', new Date(2026, 11, 15, 23, 9, 6));
    expect(env.AppId).toBe(EMR_APP_ID);
    expect(env.TokenType).toBe(EMR_TOKEN_TYPE);
    expect(env.Token).toBe('tok-1');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.Timestamp).toBe('2026-12-15T23:09:06');
    expect(env.userCode).toBe('000000');
    expect(env.deptCode).toBe('KS01');
    expect(env.zyh).toBe('01000');
  });

  it('payload không ghi đè được envelope/identity/organizeId', () => {
    const env = buildEmrEnvelope(
      { AppId: 'X', Token: 'fake', TokenType: 'MRQC', OrganizeId: 'org-x', userCode: 'hacker', deptCode: 'XX' },
      'tok-1', identity, 'org-1',
    );
    expect(env.AppId).toBe(EMR_APP_ID);
    expect(env.Token).toBe('tok-1');
    expect(env.TokenType).toBe('EMR');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.userCode).toBe('000000');
    expect(env.deptCode).toBe('KS01');
  });

  it('identityFromOperator rút đúng trường, thiếu thì rỗng không bịa', () => {
    expect(identityFromOperator({
      userCode: '000000', rygh: '000000', userName: 'Quản trị',
      departmentCode: 'KS01', staffId: 'staff-1',
    })).toEqual({
      userCode: '000000', rygh: '000000', userName: 'Quản trị',
      deptCode: 'KS01', deptName: '', staffId: 'staff-1',
    });
    expect(identityFromOperator({})).toEqual({
      userCode: '', rygh: '', userName: '', deptCode: '', deptName: '', staffId: '',
    });
  });

  it('cache token cố định 100 phút, không gia hạn khi dùng', () => {
    expect(EMR_TOKEN_CACHE_MS).toBe(100 * 60 * 1000);
    const fetchedAt = 1_000_000;
    const expiresAt = fetchedAt + EMR_TOKEN_CACHE_MS;
    expect(emrTokenCacheValid(fetchedAt + 99 * 60 * 1000 - 61_000, expiresAt)).toBe(true);
    expect(emrTokenCacheValid(expiresAt - 59_000, expiresAt)).toBe(false);
    expect(emrTokenCacheValid(expiresAt + 1, expiresAt)).toBe(false);
  });

  it('formatEmrTimestamp ISO local có đệm 0', () => {
    expect(formatEmrTimestamp(new Date(2026, 0, 2, 3, 4, 5))).toBe('2026-01-02T03:04:05');
  });
});

describe('dot-145 — schema parse dữ liệu EMR.API', () => {
  it('paged {rows,total,page,records} giữ nguyên', () => {
    const parsed = EmrPagedSchema.parse({ rows: [{ zyh: '01000' }], total: 7, page: 2, records: 7 });
    expect(parsed).toEqual({ rows: [{ zyh: '01000' }], total: 7, page: 2, records: 7 });
  });

  it('mảng thuần chuẩn hóa thành paged', () => {
    const parsed = EmrPagedSchema.parse([{ a: 1 }, { a: 2 }]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.total).toBe(2);
  });

  it('content html null thành chuỗi rỗng, meta giữ nguyên', () => {
    const parsed = EmrContentSchema.parse({ html: null, meta: { blid: 'b1' } });
    expect(parsed.html).toBe('');
    expect(parsed.meta).toEqual({ blid: 'b1' });
  });

  it('ack chuẩn hóa bool/object (CreateRecord {blid})', () => {
    expect(EmrAckSchema.parse(true)).toEqual({ result: true });
    expect(EmrAckSchema.parse({ blid: 'b9' })).toEqual({ result: { blid: 'b9' } });
    expect(EmrAckSchema.parse(null)).toEqual({ result: null });
  });
});

describe('dot-145 — env EMR.API', () => {
  const saved = process.env.EMR_API_URL;
  afterEach(() => {
    if (saved === undefined) delete process.env.EMR_API_URL;
    else process.env.EMR_API_URL = saved;
  });

  it('mặc định http://127.0.0.1:5335, ghi đè bằng EMR_API_URL (bỏ / cuối)', () => {
    delete process.env.EMR_API_URL;
    expect(emrApiUrl()).toBe('http://127.0.0.1:5335');
    process.env.EMR_API_URL = 'http://127.0.0.1:9999/';
    expect(emrApiUrl()).toBe('http://127.0.0.1:9999');
  });
});
