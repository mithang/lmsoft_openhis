import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NOTICE_SEND_ACTION,
  SUPPLIER_QUERY_ACTION,
  getSuppliers,
  hospEnvelope,
  sendNoticeToUser,
} from '@/lib/hosp-api';
import { verifyIdentityEnvelope } from '@/lib/session-identity-guard';

/**
 * dot-2875 (review156 slice5, X-04/X-09 residual sau dot-2866).
 * Planning/Review senior tự approve: rà mọi đường BFF -> HOSP.API
 * 5333 ngoài /api/base. Hai đường nghiệp vụ còn unsigned là
 * MedicineSupplier/Query + notice/sendNoticeToUser (svc token +
 * org/user body trần). Ký cùng identitySig HMAC v2 (action ràng
 * "MedicineSupplier.Query" / "notice.sendNoticeToUser", identity
 * phiên thật, nonce mới, payload hash) + backend verify trước
 * CommonExecute như BaseController dot-2866; production thiếu
 * secret fail-closed phía BFF trước token/fetch như callBase
 * dot-2813. Đường còn unsigned có lý do ghi registry
 * docs/identity-sig-registry.md: Auth/GetToken (credential dịch
 * vụ, không identity người dùng), signalr/negotiate (ticket ký ở
 * bước WS, negotiate chưa ràng ticket = residual), health probe
 * GET origin (không identity/dữ liệu). Print/export đi qua
 * /api/base đã ký hoặc render local, không đường 5333 riêng.
 * web-base-web/web-sett chưa ký = residual vòng của chúng,
 * không đụng code portal khác.
 */

const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const NOW = new Date('2026-12-27T12:30:00+07:00');
const STRONG = 'dot2875-secret-du-dai-32-ky-tu-tro-len';

const appRoot = process.cwd();
const repoRoot = join(appRoot, '..', '..', '..');
const hospApi = join(repoRoot, 'Newtouch.HIS.Base', 'Newtouch.HIS.Base.HOSP.API');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readApi = (rel: string) => readFileSync(join(hospApi, rel), 'utf8');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', STRONG);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('dot2875 BFF ký suppliers/notice cùng identitySig v2 (X-09)', () => {
  it('action ràng đúng đích; envelope verify, sửa payload/org/action fail', () => {
    expect(SUPPLIER_QUERY_ACTION).toBe('MedicineSupplier.Query');
    expect(NOTICE_SEND_ACTION).toBe('notice.sendNoticeToUser');
    const sup = hospEnvelope(
      { keyword: 'skyy' },
      'tok',
      IDENTITY,
      'org-1',
      SUPPLIER_QUERY_ACTION,
    );
    expect(sup.OrganizeId).toBe('org-1');
    expect(sup.userCode).toBe('000000');
    expect(sup.identitySig).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(verifyIdentityEnvelope(sup, SUPPLIER_QUERY_ACTION)).toBe(true);
    expect(verifyIdentityEnvelope({ ...sup, keyword: 'khac' }, SUPPLIER_QUERY_ACTION)).toBe(false);
    expect(verifyIdentityEnvelope(sup, NOTICE_SEND_ACTION)).toBe(false);

    const notice = hospEnvelope(
      { orgid: 'org-1', user: '0376', message: 'Xin chào', msgid: 'm-1' },
      'tok',
      IDENTITY,
      'org-1',
      NOTICE_SEND_ACTION,
    );
    expect(verifyIdentityEnvelope(notice, NOTICE_SEND_ACTION)).toBe(true);
    // orgid đích gửi nằm trong payload hash: đổi orgid là hỏng sig.
    expect(verifyIdentityEnvelope({ ...notice, orgid: 'org-2' }, NOTICE_SEND_ACTION)).toBe(false);
    expect(verifyIdentityEnvelope({ ...notice, message: 'khac' }, NOTICE_SEND_ACTION)).toBe(false);
    // Nonce mới mỗi envelope (dedupe backend không chặn gửi lặp hợp lệ).
    const again = hospEnvelope(
      { orgid: 'org-1', user: '0376', message: 'Xin chào', msgid: 'm-1' },
      'tok',
      IDENTITY,
      'org-1',
      NOTICE_SEND_ACTION,
    );
    expect(again.identityNonce).not.toBe(notice.identityNonce);
  });

  it('production thiếu secret: suppliers/notice chặn trước fetch/token', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const fetchSpy = vi.fn(async () => {
      throw new Error('không được gọi upstream');
    });
    vi.stubGlobal('fetch', fetchSpy);
    await expect(getSuppliers('', 'org-1', IDENTITY)).rejects.toThrow(/BFF_SESSION_SECRET/);
    await expect(
      sendNoticeToUser('org-1', '0376', 'Xin chào', undefined, IDENTITY),
    ).rejects.toThrow(/BFF_SESSION_SECRET/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('identity rỗng fail-closed trước upstream (không ký danh tính trống)', async () => {
    const fetchSpy = vi.fn(async () => {
      throw new Error('không được gọi upstream');
    });
    vi.stubGlobal('fetch', fetchSpy);
    await expect(
      getSuppliers('', 'org-1', { userCode: '', userName: '' }),
    ).rejects.toThrow(/danh tính/i);
    await expect(
      sendNoticeToUser('org-1', '0376', 'Xin chào', undefined, {
        userCode: '  ',
        userName: '',
      }),
    ).rejects.toThrow(/danh tính/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('route truyền identity phiên; hosp-api không còn caller unsigned', () => {
    const hosp = readApp('src/lib/hosp-api.ts');
    expect(hosp).toContain('buildBaseEnvelope');
    expect(hosp).toContain('productionIdentitySecretError');
    // Client ký không retry transport cùng nonce (replay bị dedupe).
    expect(hosp).toContain('maxRetries: 0');
    const suppliers = readApp('src/app/api/hosp/suppliers/route.ts');
    expect(suppliers).toContain('identityFromOperator(operator)');
    const notice = readApp('src/app/api/hosp/notice/route.ts');
    expect(notice).toContain('userCode: sender');
  });
});

describe('dot2875 backend verify suppliers/notice + registry/docs', () => {
  it('hai controller verify trước CommonExecute, org notice khớp envelope', () => {
    for (const [file, action] of [
      ['MedicineSupplierController.cs', 'MedicineSupplier.Query'],
      ['NoticeController.cs', 'notice.sendNoticeToUser'],
    ] as const) {
      const cs = readApi(join('Controllers', file));
      expect(cs).toContain(action);
      expect(cs).toContain('VerifyIdentitySig');
      // Verify chạy trước lời gọi CommonExecute thật (không tính
      // chữ CommonExecute trong comment đầu file NoticeController).
      expect(cs.indexOf('VerifyIdentitySig("')).toBeLessThan(
        cs.search(/CommonExecute\s*[<(]/),
      );
      expect(cs).toContain('IdentitySigInvalidResponse');
    }
    const notice = readApi(join('Controllers', 'NoticeController.cs'));
    expect(notice).toContain('notice?.orgid');
    const base = readApi(join('Envelope', 'ApiControllerBase.cs'));
    expect(base).toContain('IdentitySigVerifier.Verify');
    expect(base).toContain('ReadRawBody');
    expect(base).toContain('IDENTITY_SIG_INVALID');
    const program = readApi('Program.cs');
    expect(program).toContain('/api/MedicineSupplier');
    expect(program).toContain('/api/notice');
  });

  it('registry ghi đủ đường 5333 + residual portal khác/negotiate/GetToken', () => {
    const path = join(appRoot, 'docs', 'identity-sig-registry.md');
    expect(existsSync(path)).toBe(true);
    const doc = readFileSync(path, 'utf8');
    for (const needle of [
      '/api/Base/',
      'MedicineSupplier/Query',
      'notice/sendNoticeToUser',
      'Auth/GetToken',
      'signalr/negotiate',
      'hubTicket',
      'connection-status',
      'print',
      'web-base-web',
      'web-sett',
      'BFF_SESSION_SECRET',
      'NOTICE_HUB_TICKET_SECRET',
      'IDENTITY_SIG_INVALID',
    ]) {
      expect(doc).toContain(needle);
    }
    const config = readApp('docs/config-matrix.md');
    expect(config).toContain('identity-sig-registry.md');
    expect(config).not.toContain('Backend C# verify `identitySig` + replay trong cửa sổ ±5 phút là residual');
  });
});
