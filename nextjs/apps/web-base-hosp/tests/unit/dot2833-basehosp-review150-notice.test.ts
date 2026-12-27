import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2833 review150 slice3 (Notice X-16/A081/A114/A115, sau
 * dot-2826). Planning/Review (senior tu approve, quy trinh 6
 * buoc): residual lon nhat con lai la hub backend khong auth —
 * ai biet URL /signalr cung tu khai user/orgid mao danh nhan
 * thong bao cua nguoi khac, goi SendToAll/JoinGroup broadcast
 * gia, GET getmsg broadcast khong auth; BFF chi bao dam duong
 * chinh thuc lay identity tu session. Thiet ke senior approve:
 * (1) BFF mint hub ticket HMAC-SHA256 ngan han (120s, domain
 * rieng, secret BFF_SESSION_SECRET >=32 qua
 * identitySigningSecret) rang orgId+user+appId+exp+nonce;
 * production thieu secret thi negotiate 502 IDENTITY_CONFIG
 * truoc upstream (fail-closed nhu dot-2813), ngoai production
 * thieu secret thi hubTicket=null staged. Client validator
 * chot dinh dang ticket, buildHubWebSocketUrl gan hubticket.
 * (2) Backend NoticeHub (HOSP.API): env
 * NOTICE_HUB_TICKET_SECRET dat (>=32; dat ma ngan = loi cau
 * hinh, tu choi het) thi bat buoc ticket hop le dung identity
 * query, sai/het han/tamper -> HubException truoc khi dang ky;
 * chua dat thi staged legacy nhung van fail-closed identity
 * rong/chua ':'/trang/dai >256 (truoc day tao khoa ":" an
 * danh). Tran 10 connection/user (2 phien/tab hop le).
 * (3) Method hub client-goi-duoc (SendToAll/.../JoinGroup)
 * luon HubException: push chi tu server qua IHubContext +
 * NoticeController.SendNoticeToUser [DefaultAuthorize]; GET
 * getmsg khong con broadcast Clients.All (410, khong caller
 * trong repo, caller goc da comment). Khong gui notice that,
 * khong login/ghi DB; probe truly-invalid chi o validator/
 * ticket thuan (ZZFAKE-NOT-EXIST).
 */

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    post = vi.fn();
  },
  ApiError: class extends Error {
    code?: number;
  },
}));
vi.mock('@/lib/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/env')>();
  return { ...actual, manageApiUrl: () => 'http://127.0.0.1:8016' };
});
vi.mock('@/lib/manage-api', () => ({
  getAppToken: vi.fn(async () => 'token-test'),
  manageEnvelope: (data: unknown, organizeId: string) => ({
    Data: data,
    OrganizeId: organizeId,
  }),
  typedRows: (schema: unknown) => schema,
}));

import {
  mintNoticeHubTicket,
  NOTICE_HUB_TICKET_TTL_MS,
  verifyNoticeHubTicket,
} from '@/lib/notice-hub-ticket';
import {
  buildHubWebSocketUrl,
  isValidNoticeHubTicketFormat,
  parseNoticeNegotiateState,
} from '@/lib/notice-realtime';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

const identityA = { orgId: 'org-1', user: 'ZZFAKE-A', appId: 'newtouch.base.web' };
const identityB = { orgId: 'org-1', user: 'ZZFAKE-B', appId: 'newtouch.base.web' };
const NOW = 1_800_000_000_000;

afterEach(() => {
  delete process.env.BFF_SESSION_SECRET;
  delete process.env.NODE_ENV;
});

describe('dot2833 hub ticket rang identity BFF->SignalR', () => {
  it('mint/verify dung identity; 2 phien cung user nonce khac nhau deu hop le', () => {
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    const t1 = mintNoticeHubTicket(identityA, NOW);
    const t2 = mintNoticeHubTicket(identityA, NOW);
    expect(t1).toBeTruthy();
    expect(t2).toBeTruthy();
    expect(t1).not.toBe(t2);
    expect(isValidNoticeHubTicketFormat(t1)).toBe(true);
    expect(verifyNoticeHubTicket(t1, identityA, NOW + 1000)).toBe(true);
    expect(verifyNoticeHubTicket(t2, identityA, NOW + 1000)).toBe(true);
    expect(NOTICE_HUB_TICKET_TTL_MS).toBeLessThanOrEqual(300_000);
  });

  it('ticket phien A khong dung duoc cho B/khac org/khac app (2-session proof)', () => {
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    const ticketA = mintNoticeHubTicket(identityA, NOW);
    const ticketB = mintNoticeHubTicket(identityB, NOW);
    expect(verifyNoticeHubTicket(ticketA, identityB, NOW)).toBe(false);
    expect(verifyNoticeHubTicket(ticketB, identityA, NOW)).toBe(false);
    expect(
      verifyNoticeHubTicket(ticketA, { ...identityA, orgId: 'org-2' }, NOW),
    ).toBe(false);
    expect(
      verifyNoticeHubTicket(ticketA, { ...identityA, appId: 'app-khac' }, NOW),
    ).toBe(false);
    expect(
      verifyNoticeHubTicket(ticketA, { ...identityA, user: 'ZZFAKE-NOT-EXIST' }, NOW),
    ).toBe(false);
  });

  it('het han/tamper/sai dinh dang/secret khac deu fail-closed', () => {
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    const ticket = mintNoticeHubTicket(identityA, NOW) ?? '';
    expect(
      verifyNoticeHubTicket(ticket, identityA, NOW + NOTICE_HUB_TICKET_TTL_MS + 1000),
    ).toBe(false);
    const parts = ticket.split('.');
    const tampered = [...parts.slice(0, 3), `${parts[3].slice(0, -1)}${parts[3].endsWith('A') ? 'B' : 'A'}`].join('.');
    expect(verifyNoticeHubTicket(tampered, identityA, NOW)).toBe(false);
    for (const bad of ['', 'v1', 'v2.1.abc.def', `${ticket} `, ` ${ticket}`, null, 42]) {
      expect(verifyNoticeHubTicket(bad as never, identityA, NOW)).toBe(false);
      expect(isValidNoticeHubTicketFormat(bad)).toBe(false);
    }
    process.env.BFF_SESSION_SECRET = 'y'.repeat(40);
    expect(verifyNoticeHubTicket(ticket, identityA, NOW)).toBe(false);
  });

  it('thieu/ngan secret thi mint null (khong ky gia), identity hong thi null', () => {
    delete process.env.BFF_SESSION_SECRET;
    expect(mintNoticeHubTicket(identityA, NOW)).toBeNull();
    process.env.BFF_SESSION_SECRET = 'ngan';
    expect(mintNoticeHubTicket(identityA, NOW)).toBeNull();
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    expect(mintNoticeHubTicket({ ...identityA, user: 'a:b' }, NOW)).toBeNull();
    expect(mintNoticeHubTicket({ ...identityA, orgId: '' }, NOW)).toBeNull();
    expect(mintNoticeHubTicket(identityA, Number.NaN)).toBeNull();
  });
});

describe('dot2833 client chot ticket + gan vao WS URL', () => {
  it('parseNoticeNegotiateState nhan ticket hop le/null, tu choi ticket hong', () => {
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    const ticket = mintNoticeHubTicket(identityA, NOW);
    const base = {
      ok: true,
      hubUrl: 'http://127.0.0.1:5333/signalr',
      connectionToken: 'token-1',
      user: identityA.user,
      orgId: identityA.orgId,
      appId: identityA.appId,
    };
    // dot-2838: parse chot cua so tuoi exp theo nowMs truyen vao.
    expect(parseNoticeNegotiateState({ ...base, hubTicket: ticket }, NOW)?.hubTicket).toBe(ticket);
    expect(parseNoticeNegotiateState({ ...base, hubTicket: null })?.hubTicket).toBeNull();
    expect(parseNoticeNegotiateState(base)?.hubTicket).toBeNull();
    for (const bad of ['v1.1.x.y', `${ticket} `, 42, '']) {
      expect(parseNoticeNegotiateState({ ...base, hubTicket: bad })).toBeNull();
    }
  });

  it('buildHubWebSocketUrl gan hubticket, ticket hong nem loi generic', () => {
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    const ticket = mintNoticeHubTicket(identityA, NOW) ?? '';
    const url = new URL(
      buildHubWebSocketUrl('http://127.0.0.1:5333/signalr', 'token-1', {
        user: identityA.user,
        orgId: identityA.orgId,
        appId: identityA.appId,
        hubTicket: ticket,
      }),
    );
    expect(url.searchParams.get('hubticket')).toBe(ticket);
    expect(url.searchParams.get('user')).toBe(identityA.user);
    const noTicket = new URL(
      buildHubWebSocketUrl('http://127.0.0.1:5333/signalr', 'token-1', {
        user: identityA.user,
        orgId: identityA.orgId,
        appId: identityA.appId,
      }),
    );
    expect(noTicket.searchParams.has('hubticket')).toBe(false);
    expect(() =>
      buildHubWebSocketUrl('http://127.0.0.1:5333/signalr', 'token-1', {
        user: identityA.user,
        orgId: identityA.orgId,
        appId: identityA.appId,
        hubTicket: 'v1.1.x.y',
      }),
    ).toThrow(/Thiếu thông tin kết nối hub/);
  });

  it('BFF negotiate mint ticket + production thieu secret fail-closed truoc upstream', () => {
    const route = read('src/app/api/thong-bao/route.ts');
    expect(route).toContain('mintNoticeHubTicket');
    expect(route).toContain('IDENTITY_CONFIG');
    expect(route.indexOf('IDENTITY_CONFIG')).toBeLessThan(
      route.indexOf('fetch(negotiateUrl'),
    );
    expect(route).toContain('hubTicket');
    const component = read('src/components/NoticeRealtime.tsx');
    expect(component).toContain('hubTicket');
  });
});

describe('dot2833 backend hub auth/fail-closed (source contract)', () => {
  // dot-2897: verify tach sang NoticeHubTicketVerifier dung
  // chung negotiate + hub — source contract doc ca hai file.
  const hub = () =>
    readRepo('Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Hubs/NoticeHub.cs') +
    readRepo('Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Hubs/NoticeHubTicketVerifier.cs');

  it('hub verify ticket HMAC khi co secret, identity rong/hong bi tu choi', () => {
    const src = hub();
    expect(src).toContain('NOTICE_HUB_TICKET_SECRET');
    expect(src).toContain('HMACSHA256');
    expect(src).toContain('FixedTimeEquals');
    expect(src).toContain('HubException');
    expect(src).toContain('ohis-next-notice-hub:base-hosp:v1');
    // Tu choi truoc khi dang ky connection vao _users.
    expect(src.indexOf('ValidateConnection')).toBeLessThan(
      src.indexOf('_users.GetOrAdd'),
    );
    expect(src).toContain('MaxConnectionsPerUser');
  });

  it('method broadcast/group client-goi-duoc bi cam, getmsg khong broadcast', () => {
    const src = hub();
    expect(src).not.toContain('Clients.All.SendAsync');
    expect(src).not.toContain('Clients.Others');
    expect(src).not.toContain('AddToGroupAsync');
    const ctrl = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/NoticeController.cs',
    );
    expect(ctrl).not.toContain('Clients.All');
    expect(ctrl).toContain('410');
    // Duong push hop le giu nguyen: DefaultAuthorize + Clients.Client.
    expect(ctrl).toContain('[DefaultAuthorize]');
    expect(ctrl).toContain('Clients.Client(connectionId)');
  });
});
