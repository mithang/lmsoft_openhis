import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * Vòng 6 S1 (session): nối requireApiOperator/withRefresh (vòng 5,
 * trong lib) vào toàn bộ route nghiệp vụ chưa nối. Trước vòng này
 * route nghiệp vụ chỉ gọi getSession/getUsersOperator (trượt 30
 * phút phía máy chủ) mà không phát lại Set-Cookie, nên thao tác
 * nghiệp vụ liên tục vẫn bị trình duyệt xóa cookie ở phút 30.
 *
 * Workflow: Planning (quét toàn bộ src/app/api, phân loại auth đã
 * gia hạn vòng 4 / health công khai / nghiệp vụ chưa nối) → Review
 * (hợp đồng vòng 5: 401 không gia hạn, mọi response sau guard bọc
 * withRefresh kể cả lỗi 4xx/5xx, usersOk/usersError truyền req)
 * → Development (chỉ src/app/api/**) → Testing (test này: quét
 * tĩnh toàn bộ route + hành vi thật trên route đại diện GET/POST/
 * nguoi-dung) → Review (không đổi nghiệp vụ/shape/status) →
 * Publishing (1 commit, không merge/push — parent làm).
 *
 * Vòng 60 S1: đỏ tồn dư ở nguoi-dung/[account]/vai-tro — route
 * thêm vòng 18 dùng helper prepare(req, params) dùng chung cho
 * GET+POST nên chỉ có 1 điểm gọi requireApiOperator(req) cho 2
 * handler, assertion đếm điểm gọi == số handler (viết vòng 6,
 * trước khi có mẫu prepare) đỏ dù hành vi guard/gia hạn đúng
 * (chứng minh hành vi ở mrqc-r60-s1-*.test.ts). Đây là
 * assertion cũ, không phải defect: prepare gọi guard trước mọi
 * upstream, 401 (vắng phiên, thiếu mã người thao tác/tổ chức
 * vòng 56) không gia hạn, lỗi/success qua fail(guard,...)/
 * guard.withRefresh/usersError(req). Quét tĩnh nay nhận diện
 * mẫu helper dùng chung nhưng chặt hơn cũ: từng handler phải
 * gọi guard trực tiếp hoặc gọi helper chứa guard TRƯỚC return
 * đầu tiên và trả response của helper khi guard trượt; mọi
 * NextResponse.json phải phân loại được (bọc withRefresh/
 * guard.withRefresh thì không phải 401, trần thì phải 401),
 * dạng lạ không phân loại được là đỏ thay vì lọt qua như cũ
 * (guard.withRefresh/{ response: ... } từng không bị quét).
 */
vi.mock('@/lib/baseapi', () => ({
  getMediUsageList: vi.fn(),
  getDrugFormulationUsageList: vi.fn(),
}));
vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: 'org-demo',
  getNoticeUnReadProc: vi.fn(),
}));
vi.mock('@/lib/mrqc-api', () => ({
  getSysConfigList: vi.fn(),
  submitSysConfig: vi.fn(),
}));
vi.mock('@/lib/users', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/users')>();
  return { ...actual, fetchSysUserPage: vi.fn() };
});

import { GET as getDrugUsage } from '@/app/api/drug-usage/route';
import { GET as getNguoiDung } from '@/app/api/nguoi-dung/route';
import { POST as postCaiDat } from '@/app/api/qc/cai-dat/route';
import { GET as getChuaDoc } from '@/app/api/qc/thong-bao/chua-doc/route';
import { getMediUsageList } from '@/lib/baseapi';
import { getNoticeUnReadProc } from '@/lib/manage-api';
import { fetchSysUserPage } from '@/lib/users';

const OPERATOR = { userId: 'u-r6s1', userCode: '000000', userName: 'Quản trị', topOrganizeId: 'org' };
const MINUTE = 60_000;

function walkRoutes(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walkRoutes(p);
    return e.name === 'route.ts' ? [p] : [];
  });
}

describe('mrqc-r6-s1 quét tĩnh: mọi route nghiệp vụ đã nối requireApiOperator/withRefresh', () => {
  const apiDir = join(process.cwd(), 'src/app/api');
  const business = walkRoutes(apiDir).filter((p) => {
    const rel = relative(apiDir, p);
    return !rel.startsWith('auth/') && rel !== 'health/route.ts';
  });

  it('có đủ route nghiệp vụ để quét (không quét rỗng)', () => {
    expect(business.length).toBeGreaterThanOrEqual(30);
  });

  it('mỗi handler nghiệp vụ guard bằng requireApiOperator (trực tiếp hoặc helper dùng chung), không còn getSession/getUsersOperator trực tiếp', () => {
    for (const file of business) {
      const src = readFileSync(file, 'utf8');
      const rel = relative(apiDir, file);
      expect(src, rel).not.toContain('getSession(');
      expect(src, rel).not.toContain('getUsersOperator(');
      // Helper cục bộ chứa điểm gọi guard (mẫu prepare vòng 18):
      // thân helper tính tới khai báo function cấp cao kế tiếp.
      const guardHelpers = new Set<string>();
      for (const m of src.matchAll(/(?:^|\n)(?:export )?(?:async )?function (\w+)\(/g)) {
        const rest = src.slice(m.index + m[0].length);
        const nextFn = rest.search(/\n(?:export )?(?:async )?function \w+\(/);
        const body = nextFn === -1 ? rest : rest.slice(0, nextFn);
        if (body.includes('requireApiOperator(req)')) guardHelpers.add(m[1]);
      }
      const handlerStarts = [
        ...src.matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)\(/g),
      ];
      expect(handlerStarts.length, rel).toBeGreaterThan(0);
      handlerStarts.forEach((h, i) => {
        const end =
          i + 1 < handlerStarts.length ? handlerStarts[i + 1].index : src.length;
        const body = src.slice(h.index, end);
        const label = `${rel} ${h[1]}`;
        const directAt = body.indexOf('requireApiOperator(req)');
        const helperCall = [...guardHelpers]
          .map((name) => ({ name, at: body.search(new RegExp(`\\b${name}\\(`)) }))
          .filter((c) => c.at !== -1)
          .sort((a, b) => a.at - b.at)[0];
        const guardAt =
          directAt !== -1 && (helperCall === undefined || directAt < helperCall.at)
            ? directAt
            : helperCall?.at;
        expect(guardAt, `${label}: handler phải qua guard`).toBeDefined();
        // Guard phải chạy trước return đầu tiên của handler —
        // không handler nào trả response rồi mới guard.
        const firstReturn = body.search(/\breturn\b/);
        expect(
          firstReturn === -1 || (guardAt as number) < firstReturn,
          `${label}: guard phải trước return đầu tiên`,
        ).toBe(true);
        if (directAt === -1) {
          // Mẫu helper dùng chung: handler phải trả response
          // guard-trượt của helper (prep.response) thay vì đi
          // tiếp khi không có guard.
          expect(body, `${label}: phải trả response của helper khi guard trượt`).toMatch(
            /return \w+\.response;/,
          );
        }
      });
    }
  });

  it('mọi NextResponse.json sau guard đều bọc withRefresh/guard.withRefresh/fail(guard); nhánh 401 không bọc', () => {
    for (const file of business) {
      const src = readFileSync(file, 'utf8');
      const rel = relative(apiDir, file);
      // Phân loại MỌI NextResponse.json theo tiền tố ngay trước
      // nó; dạng không nhận diện được là đỏ (vòng 60: cũ chỉ
      // quét `return (withRefresh()?NextResponse.json` nên
      // guard.withRefresh và { response: ... } lọt khỏi quét).
      for (const m of src.matchAll(/NextResponse\.json/g)) {
        const before = src.slice(Math.max(0, m.index - 60), m.index);
        const wrapped = /(?:^|[^\w.])(?:guard\.)?withRefresh\(\s*$/.test(before);
        const bare = /(?:return|response:)\s+$/.test(before);
        expect(
          wrapped || bare,
          `${rel}: NextResponse.json dạng lạ không phân loại được tại ${m.index}`,
        ).toBe(true);
        const ahead = src.slice(m.index, m.index + 600);
        const is401 = /status: 401/.test(ahead.split(/\n\s*return /)[0]);
        if (is401) {
          expect(wrapped, `${rel}: 401 không được gia hạn`).toBe(false);
        } else {
          expect(wrapped, `${rel}: response sau guard phải bọc withRefresh`).toBe(true);
        }
      }
      // Helper fail(guard, ...) phải tự bọc guard.withRefresh và
      // không caller nào dùng nó cho 401 (401 không gia hạn).
      if (src.includes('function fail(guard')) {
        expect(src, `${rel}: fail phải bọc guard.withRefresh`).toContain(
          'return guard.withRefresh(NextResponse.json',
        );
        for (const m of src.matchAll(/fail\(guard,/g)) {
          expect(
            src.slice(m.index, m.index + 400),
            `${rel}: fail(guard) không dùng cho 401`,
          ).not.toContain(', 401)');
        }
      }
      // usersOk/usersError phải nhận req để gia hạn (vòng 5), 401 của
      // usersError tự chặn gia hạn trong lib; usersUnauthorized không bọc.
      for (const m of src.matchAll(/return users(Ok|Error)\(/g)) {
        const end = src.indexOf(');', m.index);
        expect(src.slice(m.index, end), `${rel}: users${m[1]} phải truyền req`).toContain('req');
      }
      expect(src, rel).not.toContain('withRefresh(usersUnauthorized');
    }
  });
});

describe('mrqc-r6-s1 hành vi thật: gia hạn cookie trên route nghiệp vụ, 401 không gia hạn', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.setSystemTime(Date.UTC(2027, 3, 10, 0, 0, 0));
    vi.mocked(getMediUsageList).mockResolvedValue([]);
    vi.mocked(getNoticeUnReadProc).mockResolvedValue([]);
    vi.mocked(fetchSysUserPage).mockResolvedValue({
      rows: [],
      total: 0,
      departmentFiltered: false,
    } as never);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function req(
    url: string,
    cookie?: string,
    init?: { method?: string; headers?: Record<string, string>; body?: string },
  ): NextRequest {
    return new NextRequest(`http://127.0.0.1:3020${url}`, {
      ...init,
      headers: {
        ...(cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  }

  /** Mint phiên rồi nhảy tới phút 29 (qua throttle 60 giây). */
  function agedSessionId(): string {
    const s = createSession(OPERATOR);
    vi.setSystemTime(Date.now() + 29 * MINUTE);
    return s.id;
  }

  it('GET nghiệp vụ (drug-usage, mẫu không dùng operator): 200 kèm Set-Cookie Max-Age=1800', async () => {
    const id = agedSessionId();
    const res = await getDrugUsage(req('/api/drug-usage', id));
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=${id}`);
    expect(setCookie).toContain('Max-Age=1800');
    expect(setCookie).toContain('HttpOnly');
  });

  it('GET qc (chua-doc): 400 tham số lạ sau guard vẫn gia hạn; 401 vắng/giả cookie không gia hạn, không gọi upstream', async () => {
    const id = agedSessionId();
    const bad = await getChuaDoc(req('/api/qc/thong-bao/chua-doc?la=1', id));
    expect(bad.status).toBe(400);
    expect(bad.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');

    vi.clearAllMocks();
    const anon = await getChuaDoc(req('/api/qc/thong-bao/chua-doc'));
    expect(anon.status).toBe(401);
    expect(anon.headers.get('Set-Cookie')).toBeNull();
    const forged = await getChuaDoc(req('/api/qc/thong-bao/chua-doc', 'khong-ton-tai'));
    expect(forged.status).toBe(401);
    expect(forged.headers.get('Set-Cookie')).toBeNull();
    expect(getNoticeUnReadProc).not.toHaveBeenCalled();
  });

  it('POST ghi (cai-dat): 400 body sai sau guard vẫn gia hạn, không ghi upstream; 401 không gia hạn', async () => {
    const id = agedSessionId();
    const res = await postCaiDat(
      req('/api/qc/cai-dat', id, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ la: 1 }),
      }),
    );
    expect(res.status).toBe(400);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');

    const anon = await postCaiDat(
      req('/api/qc/cai-dat', undefined, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: 'x', value: 'y' }),
      }),
    );
    expect(anon.status).toBe(401);
    expect(anon.headers.get('Set-Cookie')).toBeNull();
  });

  it('502 upstream sau guard (drug-usage) vẫn gia hạn cookie phiên sống', async () => {
    const id = agedSessionId();
    vi.mocked(getMediUsageList).mockRejectedValue(new Error('hỏng'));
    const res = await getDrugUsage(req('/api/drug-usage', id));
    expect(res.status).toBe(502);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');
  });

  it('nguoi-dung qua lib users: 200 usersOk truyền req gia hạn; 401 usersUnauthorized không gia hạn', async () => {
    const id = agedSessionId();
    const res = await getNguoiDung(req('/api/nguoi-dung', id));
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie') ?? '').toContain(`${SESSION_COOKIE}=${id}`);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');

    const anon = await getNguoiDung(req('/api/nguoi-dung'));
    expect(anon.status).toBe(401);
    expect(anon.headers.get('Set-Cookie')).toBeNull();
    await expect(anon.json()).resolves.toMatchObject({ ok: false, kind: 'AUTH' });
  });

  it('trong throttle 60 giây: 200 không phát lại Set-Cookie (không spam cookie)', async () => {
    const s = createSession(OPERATOR);
    vi.setSystemTime(Date.now() + 30_000);
    const res = await getDrugUsage(req('/api/drug-usage', s.id));
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie')).toBeNull();
  });
});
