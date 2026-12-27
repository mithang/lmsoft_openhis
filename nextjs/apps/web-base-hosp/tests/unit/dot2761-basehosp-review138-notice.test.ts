import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2761 review138 slice5 (notice identity colon/NFC, tiep
 * dot-2755; khong gui notice that, 0 POST/DB/login): dot-2755
 * chuan hoa NFC + chan ":" o segment nguoi nhan va identity
 * phia client (parseNoticeNegotiateState/buildHubWebSocketUrl)
 * nhung identity SESSION phia BFF con nguyen van o hai route:
 *
 * 1) POST /api/hosp/notice: orgId session dang NFD duoc gui
 * thang FindUser(orgNFD, recipientNFC) khoa ordinal
 * "orgNFD:recipient" trong khi phien noi da chuan hoa NFC
 * (dot-2755) -> khong bao gio khop, ack SUCCESS +
 * recipientCount dem phantom (residual ghi ro o report r137).
 * Org session chua ":" ("a:b") + recipient "c" khoa "a:b:c"
 * trung phien cap danh tinh khac (org "a", user "b:c" noi tu
 * client ngoai Next) -> gui nham nguoi/co so.
 *
 * 2) POST /api/thong-bao negotiate: user/orgId session NFD
 * duoc gui upstream + tra client nguyen van (client tu chuan
 * hoa khi noi WS, nhung BFF cap identity lech dang chuan);
 * user/orgId chua ":" van duoc BFF tra ok:true + goi upstream
 * negotiate roi client moi tu choi (parseNoticeNegotiateState
 * null) -> loi generic + retry vo ich, thay vi fail-closed
 * 403 terminal ngay tai BFF nhu NO_USER/NO_ORGANIZE.
 *
 * Nay BFF chuan hoa NFC thanh phan khoa hub cua session o ca
 * hai route va fail-closed 403 (khong goi upstream) khi
 * identity chua ":"/trang ben trong/ky tu an/gia mao/vuot
 * tran 256 nhu validator client. Khong fallback lang sang
 * userId/organizeId khac: doi danh tinh/pham vi co so am
 * tham con nguy hiem hon bao loi ro. Message/msgid/recipient
 * giu nguyen quy tac dot-2755 (msgid chua ":" van hop le).
 */

// NFD: e + combining circumflex + combining tilde = ễ (NFC U+1EC5).
const USER_NFD = 'nguye\u0302\u0303n';
const USER_NFC = 'nguy\u1ec5n';
// NFD: o + combining horn (+ combining hook) = ơ/ở.
const ORG_NFD = 'co\u031b-so\u031b\u0309';
const ORG_NFC = 'c\u01a1-s\u1edf';

const mocks = vi.hoisted(() => ({
  sendNoticeToUser: vi.fn(async () => undefined),
  operator: {
    userCode: '000000',
    userId: 'u-1',
    topOrganizeId: 'org-1',
    organizeId: 'org-1',
  } as Record<string, string>,
}));

vi.mock('@/lib/session-adopt', () => ({
  getOrAdoptSession: vi.fn(async () => ({ operator: mocks.operator })),
  applySessionCookie: (_req: unknown, _resolution: unknown, res: Response) => res,
}));

vi.mock('@/lib/hosp-api', () => ({
  sendNoticeToUser: mocks.sendNoticeToUser,
}));

function sendReq(body: unknown): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/hosp/notice', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function negotiateReq(): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
    method: 'POST',
    // dot-2816: negotiate chi nhan JSON {}.
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
}

function stubHubFetch() {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(
    async () =>
      new Response(
        JSON.stringify({
          connectionId: 'cid',
          connectionToken: 'tok-9',
          negotiateVersion: 1,
          availableTransports: [
            { transport: 'WebSockets', transferFormats: ['Text'] },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  mocks.sendNoticeToUser.mockReset();
  mocks.sendNoticeToUser.mockResolvedValue(undefined);
  mocks.operator = {
    userCode: '000000',
    userId: 'u-1',
    topOrganizeId: 'org-1',
    organizeId: 'org-1',
  };
  vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('dot-2761 orgId session duong gui chuan hoa NFC + colon fail-closed', () => {
  it('org session NFD -> gui NFC khop khoa phien noi, recipient/msgid giu quy tac cu', async () => {
    mocks.operator.topOrganizeId = ORG_NFD;
    mocks.operator.organizeId = ORG_NFD;
    const { POST } = await import('@/app/api/hosp/notice/route');
    const res = await POST(
      sendReq({ user: USER_NFD, message: 'Thong bao', msgid: 'msg:1' }),
    );
    expect(res.status).toBe(200);
    expect(mocks.sendNoticeToUser).toHaveBeenCalledTimes(1);
    expect(mocks.sendNoticeToUser).toHaveBeenCalledWith(
      ORG_NFC,
      USER_NFC,
      'Thong bao',
      'msg:1',
      { userCode: '000000', userName: '' },
    );
  });

  it('org session chua ":"/trang/ky tu an -> 403, khong gui upstream, khong fallback org khac', async () => {
    const { POST } = await import('@/app/api/hosp/notice/route');
    for (const badOrg of ['a:b', 'org 1', 'org\u200b1', 'org\uff1a1']) {
      mocks.operator.topOrganizeId = badOrg;
      // organizeId hop le van khong duoc fallback lang: pham vi
      // co so cua phien la topOrganizeId nhu duong noi.
      mocks.operator.organizeId = 'org-1';
      const res = await POST(sendReq({ user: '000000', message: 'Thong bao' }));
      expect(res.status, badOrg).toBe(403);
      const body = (await res.json()) as { ok?: boolean; kind?: string };
      expect(body.ok).toBe(false);
      expect(body.kind).toBe('INVALID_ORGANIZE');
    }
    expect(mocks.sendNoticeToUser).not.toHaveBeenCalled();
  });

  it('org session NFC that giu nguyen', async () => {
    const { POST } = await import('@/app/api/hosp/notice/route');
    const res = await POST(sendReq({ user: '000000', message: 'Thong bao' }));
    expect(res.status).toBe(200);
    expect(mocks.sendNoticeToUser).toHaveBeenCalledWith(
      'org-1',
      '000000',
      'Thong bao',
      undefined,
      { userCode: '000000', userName: '' },
    );
  });
});

describe('dot-2761 identity session negotiate chuan hoa NFC + colon fail-closed', () => {
  it('user/orgId session NFD -> upstream + response deu NFC', async () => {
    mocks.operator.userCode = USER_NFD;
    mocks.operator.topOrganizeId = ORG_NFD;
    mocks.operator.organizeId = ORG_NFD;
    const fetchMock = stubHubFetch();
    const { POST } = await import('@/app/api/thong-bao/route');
    const res = await POST(negotiateReq());
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.user).toBe(USER_NFC);
    expect(body.orgId).toBe(ORG_NFC);
    const upstream = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(upstream.searchParams.get('user')).toBe(USER_NFC);
    expect(upstream.searchParams.get('orgid')).toBe(ORG_NFC);
  });

  it('user/orgId session chua ":" -> 403 terminal, khong goi upstream, khong fallback danh tinh khac', async () => {
    const fetchMock = stubHubFetch();
    const { POST } = await import('@/app/api/thong-bao/route');

    mocks.operator.userCode = 'a:b';
    // userId hop le khong duoc fallback lang: nguoi gui tim
    // theo userCode, noi bang userId la connected gia.
    mocks.operator.userId = 'u-1';
    let res = await POST(negotiateReq());
    expect(res.status).toBe(403);
    expect(((await res.json()) as { kind?: string }).kind).toBe('INVALID_USER');

    mocks.operator.userCode = '000000';
    mocks.operator.topOrganizeId = 'a:b';
    mocks.operator.organizeId = 'org-1';
    res = await POST(negotiateReq());
    expect(res.status).toBe(403);
    expect(((await res.json()) as { kind?: string }).kind).toBe(
      'INVALID_ORGANIZE',
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('identity NFC that giu nguyen', async () => {
    const fetchMock = stubHubFetch();
    const { POST } = await import('@/app/api/thong-bao/route');
    const res = await POST(negotiateReq());
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.user).toBe('000000');
    expect(body.orgId).toBe('org-1');
    const upstream = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(upstream.searchParams.get('user')).toBe('000000');
    expect(upstream.searchParams.get('orgid')).toBe('org-1');
  });
});
