import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  EMR_APP_ID, EMR_TOKEN_CACHE_MS, EMR_TOKEN_TYPE, EmrAckSchema, EmrRecordContentSchema,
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
    const env = buildEmrEnvelope({ zyh: '01000' }, 'tok-1', identity, 'org-1', new Date(Date.UTC(2026, 11, 15, 16, 9, 6)) /* dot-2050 ICT */);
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
    expect(formatEmrTimestamp(new Date(Date.UTC(2026, 0, 2, -4, 4, 5)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-01-02T03:04:05');
  });
});

describe('dot-145 — schema parse dữ liệu EMR.API', () => {
  it('paged {rows,total,page,records} giữ nguyên', () => {
    const parsed = EmrPagedSchema.parse({ rows: [{ zyh: '01000' }], total: 7, page: 2, records: 7 });
    expect(parsed).toEqual({ rows: [{ zyh: '01000' }], total: 7, page: 2, records: 7 });
  });

  it('mảng thuần fail-closed (dot-2220: Paged() luôn {rows,total,page,records})', () => {
    expect(EmrPagedSchema.safeParse([{ a: 1 }, { a: 2 }]).success).toBe(false);
  });

  it('content html/meta hợp lệ giữ nguyên; html null fail-closed (dot-2267)', () => {
    // dot-2269: meta du 22 khoa MetaOf
    const meta = { id: 'r1', blid: 'b1', zyh: '01000', blmc: null, blbt: null, bllx: '1', mbId: null, blzt: 0, blrq: null, ysgh: null, ysxm: null, parentId: null, isParent: 0, planStu: null, doctype: 'html', creatorCode: '000000', createTime: '2026-12-15T10:00:00', lastModifierCode: null, lastModifyTime: null, blxtmc_yj: null, isLock: null, lockUserCode: null };
    const parsed = EmrRecordContentSchema.parse({ html: '<p>x</p>', meta });
    expect(parsed.html).toBe('<p>x</p>');
    expect(parsed.meta).toEqual(meta);
    expect(EmrRecordContentSchema.safeParse({ html: null, meta: { blid: 'b1' } }).success).toBe(false);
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

describe('dot-145 fix verifier — GetToken dedupe song song + retry token invalid', () => {
  const ctx = {
    identity: { userCode: '000000', rygh: '000000', userName: 'Quản trị', deptCode: '', deptName: '', staffId: '' },
    organizeId: 'org-1',
  };
  const jsonRes = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

  async function freshApi(fetchMock: ReturnType<typeof vi.fn>) {
    vi.resetModules();
    // Cache token nằm trên globalThis (dùng chung giữa route instances) —
    // xóa giữa các test để không rò token test trước.
    delete (globalThis as Record<symbol, unknown>)[Symbol.for('his-next.emr-token-store')];
    process.env.SVC_NEXTJS_ACCOUNT = 'svc-test';
    process.env.SVC_NEXTJS_PASSWORD = 'pw-test';
    vi.stubGlobal('fetch', fetchMock);
    return import('@/lib/emr-api');
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.SVC_NEXTJS_ACCOUNT;
    delete process.env.SVC_NEXTJS_PASSWORD;
  });

  it('2 caller song song chỉ gọi GetToken 1 lần, cùng nhận 1 token', async () => {
    let tokenCalls = 0;
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('/api/Auth/GetToken')) {
        tokenCalls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return jsonRes({ code: 10000, msg: '', data: { token: `tok-${tokenCalls}` } });
      }
      // dot-2220: GetNursingGrid là paged {rows,total,page,records}
      // (Paged() gốc), GetNursingPatTree là mảng thuần.
      return jsonRes({
        code: 10000, msg: '',
        data: String(url).includes('GetNursingGrid')
          ? { rows: [], total: 0, page: 1, records: 0 }
          : [],
      });
    });
    const api = await freshApi(fetchMock);
    const [a, b] = await Promise.all([
      api.getNursingPatTree('1', '', ctx),
      api.getNursingGrid({ zyh: '01000' }, ctx),
    ]);
    expect(tokenCalls).toBe(1);
    expect(a).toEqual([]);
    expect(b.rows).toEqual([]);
  });

  it('token invalid → bỏ cache, xin token mới, retry đúng 1 lần rồi thành công', async () => {
    let tokenCalls = 0;
    let emrCalls = 0;
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('/api/Auth/GetToken')) {
        tokenCalls += 1;
        return jsonRes({ code: 10000, msg: '', data: { token: `tok-${tokenCalls}` } });
      }
      emrCalls += 1;
      if (emrCalls === 1) {
        return jsonRes({ code: 40004, msg: 'Token không hợp lệ hoặc đã hết hạn', data: null });
      }
      return jsonRes({ code: 10000, msg: '', data: [{ zyh: '01000' }] });
    });
    const api = await freshApi(fetchMock);
    const rows = await api.getNursingPatTree('1', '', ctx);
    expect(rows).toEqual([{ zyh: '01000' }]);
    expect(tokenCalls).toBe(2);
    expect(emrCalls).toBe(2);
  });

  it('isEmrTokenInvalidError chỉ khớp lỗi token, không khớp lỗi nghiệp vụ khác', async () => {
    const api = await freshApi(vi.fn());
    expect(api.isEmrTokenInvalidError(new Error('Token không hợp lệ hoặc đã hết hạn'))).toBe(true);
    expect(api.isEmrTokenInvalidError(new Error('Loại khám ngoại trú không hợp lệ.'))).toBe(false);
    expect(api.isEmrTokenInvalidError(new Error('HTTP 500'))).toBe(false);
  });
});
