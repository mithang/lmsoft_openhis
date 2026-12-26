import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2405 (verify392, Worker D cross-cutting D2/D3/D5 web-base-hosp):
 * - D3/X-08: session thiếu OrganizeId phải fail-closed 403 NO_ORGANIZE,
 *   không fallback DEMO_ORGANIZE_ID cứng (đọc/ghi nhầm cơ sở demo).
 * - D2/X-07 (lát cắt chứng minh được): ModuleButton write gốc chỉ hiện
 *   nút tạo/sửa/xóa/ủy quyền khi IsRoot (Views/ModuleButton/Index.cshtml)
 *   nhưng BFF /api/base cho mọi user đã login gọi thẳng -> gate root ở
 *   BFF, enrich cờ quyền thật qua BuildLoginStatusOpr khi session login
 *   trực tiếp chưa có cờ; lỗi enrich = fail-closed, không cho qua.
 * - D5/X-16: client SignalR Core thật tới NoticeHub HOSP.API /signalr
 *   (negotiate qua BFF để identity lấy từ session + tránh CORS; WS trực
 *   tiếp tới hub với query user/orgid/appid như Notice.cshtml gốc qs).
 *   Backend đẩy "sendToUser" (NoticeController.SendNoticeToUser) và
 *   "showMessage" broadcast — parser phải nhận đúng hai target này.
 */

const callBaseMock = vi.fn(async () => ({ message: 'ok' }));
vi.mock('@/lib/base-api', () => ({
  callBase: (...args: unknown[]) => callBaseMock(...(args as [])),
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    userName: op.userName ?? '',
  }),
}));

const resolveRootMock = vi.fn(async () => false);
vi.mock('@/lib/authority', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/authority')>();
  return { ...actual, resolveRootAuthority: (...args: unknown[]) => resolveRootMock(...(args as [])) };
});

import { baseBffGet, baseBffPost, baseContextFromSession } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { pickOrganizeId, sessionOrganizeId } from '@/lib/org-scope';
import { isRootOnlyWriteAction, resolveRootAuthorityWith } from '@/lib/authority';
import {
  buildHubWebSocketUrl,
  parseNegotiateResponse,
  parseSignalRFrames,
  signalRHandshakeFrame,
  signalRPingFrame,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';
import { POST as thongBaoPost } from '@/app/api/thong-bao/route';

function reqWithOperator(
  path: string,
  operator: Record<string, unknown>,
  init: NonNullable<ConstructorParameters<typeof NextRequest>[1]> = {},
): NextRequest {
  const { id } = createSession(operator as never);
  return new NextRequest(`http://127.0.0.1:3533${path}`, {
    ...init,
    headers: { ...(init.headers as Record<string, string> | undefined), cookie: `${SESSION_COOKIE}=${id}` },
  });
}

const noOrg = { userId: 'u-noorg', userCode: '000001', userName: 'Khong co so' };
const withOrg = {
  userId: 'u-1',
  userCode: '000000',
  userName: 'Quan tri',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
};

afterEach(() => {
  callBaseMock.mockClear();
  resolveRootMock.mockReset();
  resolveRootMock.mockResolvedValue(false);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('dot2405 D3 org-scope fail-closed', () => {
  it('pickOrganizeId: trim, bỏ trắng/null, không bịa org demo', () => {
    expect(pickOrganizeId(null, '  ', undefined)).toBeNull();
    expect(pickOrganizeId('  org-a  ', 'org-b')).toBe('org-a');
    expect(sessionOrganizeId(noOrg as never)).toBeNull();
    expect(sessionOrganizeId(withOrg as never)).toBe('org-top');
    expect(sessionOrganizeId(withOrg as never, 'organize')).toBe('org-sub');
    expect(sessionOrganizeId({ topOrganizeId: ' ', organizeId: 'org-sub' } as never)).toBe('org-sub');
  });

  it('baseContextFromSession thiếu org -> null (không DEMO fallback)', () => {
    expect(baseContextFromSession(reqWithOperator('/api/base', noOrg))).toBeNull();
    expect(baseContextFromSession(reqWithOperator('/api/base', withOrg))?.organizeId).toBe('org-top');
  });

  it('GET /api/base đã login thiếu org -> 403 NO_ORGANIZE, không gọi upstream', async () => {
    const res = await baseBffGet(
      reqWithOperator('/api/base?action=Organize_GetTreeGridJson', noOrg),
    );
    expect(res.status).toBe(403);
    const body = (await res.json()) as { kind?: string };
    expect(body.kind).toBe('NO_ORGANIZE');
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('POST /api/base đã login thiếu org -> 403 NO_ORGANIZE, không gọi upstream', async () => {
    const res = await baseBffPost(
      reqWithOperator('/api/base', noOrg, {
        method: 'POST',
        body: JSON.stringify({ action: 'Organize_SubmitForm', Name: 'X' }),
      }),
    );
    expect(res.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('quét tĩnh: route/lib trong phạm vi dot-2405 không còn DEMO_ORGANIZE_ID', () => {
    const root = resolve(__dirname, '../../src');
    const files = [
      'lib/base-bff.ts',
      'lib/visit-num.ts',
      'app/api/co-so/route.ts',
      'app/api/tu-dien/route.ts',
      'app/api/thong-bao/route.ts',
      'app/api/hosp/notice/route.ts',
      'app/api/hosp/suppliers/route.ts',
      'app/api/danh-muc/chan-doan/route.ts',
      'app/api/danh-muc/nhom-thu-phi/route.ts',
      'app/api/danh-muc/thu-phi/route.ts',
      'app/api/danh-muc/thu-phi/[sfxmCode]/route.ts',
      'app/api/danh-muc/thuoc/route.ts',
      'app/api/danh-muc/thuoc/[ypCode]/route.ts',
      'app/api/danh-muc/vat-tu/route.ts',
    ];
    for (const f of files) {
      expect(readFileSync(resolve(root, f), 'utf8'), f).not.toContain('DEMO_ORGANIZE_ID');
    }
  });
});

describe('dot2405 D2 ModuleButton write chỉ root', () => {
  it('nhận diện đúng 5 action ghi ModuleButton, không chặn đọc/action khác', () => {
    for (const a of [
      'ModuleButton_SubmitForm',
      'ModuleButton_DeleteForm',
      'ModuleButton_AuthAllOrganize',
      'ModuleButton_AuthCancelAllOrganize',
      'ModuleButton_UpdateAuthOrganizeList',
    ]) {
      expect(isRootOnlyWriteAction(a), a).toBe(true);
    }
    expect(isRootOnlyWriteAction('ModuleButton_GetGridJson')).toBe(false);
    expect(isRootOnlyWriteAction('Organize_SubmitForm')).toBe(false);
    expect(isRootOnlyWriteAction('User_SubmitPersonalPassword')).toBe(false);
  });

  it('resolveRootAuthorityWith: cờ session root -> true không cần enrich', async () => {
    const fetcher = vi.fn(async () => ({ isRoot: false }));
    await expect(
      resolveRootAuthorityWith({ ...withOrg, isRoot: true } as never, fetcher),
    ).resolves.toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('resolveRootAuthorityWith: session thiếu cờ -> enrich thật; userId lệch -> false', async () => {
    await expect(
      resolveRootAuthorityWith(withOrg as never, async () => ({ userId: 'u-1', isRoot: true })),
    ).resolves.toBe(true);
    await expect(
      resolveRootAuthorityWith(withOrg as never, async () => ({ userId: 'u-1', isRoot: false })),
    ).resolves.toBe(false);
    await expect(
      resolveRootAuthorityWith(withOrg as never, async () => ({ userId: 'u-khac', isRoot: true })),
    ).resolves.toBe(false);
    await expect(
      resolveRootAuthorityWith({ userCode: 'x' } as never, async () => ({ isRoot: true })),
    ).resolves.toBe(false);
  });

  it('POST ModuleButton_SubmitForm user thường -> 403, không gọi upstream', async () => {
    resolveRootMock.mockResolvedValue(false);
    const res = await baseBffPost(
      reqWithOperator('/api/base', withOrg, {
        method: 'POST',
        body: JSON.stringify({ action: 'ModuleButton_SubmitForm', Name: 'Nut' }),
      }),
    );
    expect(res.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('POST ModuleButton_SubmitForm root -> qua gate tới upstream', async () => {
    resolveRootMock.mockResolvedValue(true);
    const res = await baseBffPost(
      reqWithOperator('/api/base', { ...withOrg, isRoot: true }, {
        method: 'POST',
        body: JSON.stringify({
          action: 'ModuleButton_SubmitForm',
          // dot-2553: payload hợp lệ theo validator ModuleButton
          // hiện hành (ModuleId/Name/Code khi tạo) — payload phẳng
          // {Name} cũ bị 400 validator trước upstream từ trước base.
          entity: { ModuleId: 'm-1', Name: 'Nut', Code: 'NUT' },
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('enrich quyền lỗi -> 502 fail-closed, không gọi upstream ghi', async () => {
    resolveRootMock.mockRejectedValue(new Error('BaseAPI down'));
    const res = await baseBffPost(
      reqWithOperator('/api/base', withOrg, {
        method: 'POST',
        body: JSON.stringify({ action: 'ModuleButton_DeleteForm', keyValue: 'id-1' }),
      }),
    );
    expect(res.status).toBe(502);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2405 D5 SignalR Core protocol', () => {
  it('handshake/ping đúng khung JSON protocol ngăn bởi 0x1e', () => {
    expect(signalRHandshakeFrame()).toBe('{"protocol":"json","version":1}\u001e');
    expect(signalRPingFrame()).toBe('{"type":6}\u001e');
  });

  it('parse frames: invocation + ping + khung dở dang giữ lại', () => {
    const chunk =
      '{"type":1,"target":"sendToUser","arguments":["Xin chao",{"user":"000000"}]}\u001e' +
      '{"type":6}\u001e{"type":1,"target":"showMessa';
    const { messages, rest } = parseSignalRFrames(chunk);
    expect(messages).toHaveLength(2);
    expect(rest).toContain('showMessa');
    const next = parseSignalRFrames(rest + 'ge","arguments":["nick,Noi dung,2026-12-23"]}\u001e');
    expect(next.messages).toHaveLength(1);
    expect(next.rest).toBe('');
  });

  it('toNoticeRealtimeMessage: sendToUser/showMessage, target lạ -> null', () => {
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'sendToUser', arguments: ['Noi dung that', {}] }),
    ).toEqual({ target: 'sendToUser', text: 'Noi dung that' });
    expect(
      toNoticeRealtimeMessage({
        type: 1,
        target: 'showMessage',
        arguments: ['nick,Noi dung, co dau phay,2026-12-23 10:00:00'],
      }),
    ).toEqual({ target: 'showMessage', text: 'nick: Noi dung, co dau phay (2026-12-23 10:00:00)' });
    expect(toNoticeRealtimeMessage({ type: 6 })).toBeNull();
    expect(toNoticeRealtimeMessage({ type: 1, target: 'khongBiet', arguments: ['x'] })).toBeNull();
    expect(toNoticeRealtimeMessage(null)).toBeNull();
  });

  it('parseNegotiateResponse fail-closed khi thiếu token/WebSockets', () => {
    expect(
      parseNegotiateResponse({
        connectionId: 'cid',
        connectionToken: 'tok-1',
        negotiateVersion: 1,
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
      }),
    ).toEqual({ connectionToken: 'tok-1' });
    expect(() => parseNegotiateResponse({ connectionToken: 'tok' })).toThrow();
    expect(() =>
      parseNegotiateResponse({
        connectionToken: 'tok',
        availableTransports: [{ transport: 'LongPolling' }],
      }),
    ).toThrow();
    expect(() => parseNegotiateResponse(null)).toThrow();
  });

  it('buildHubWebSocketUrl: ws/wss + id token + qs user/orgid/appid', () => {
    const url = buildHubWebSocketUrl('http://127.0.0.1:5333/signalr', 'tok-1', {
      user: '000000',
      orgId: 'org-top',
      appId: 'newtouch.base.web',
    });
    const parsed = new URL(url);
    expect(parsed.protocol).toBe('ws:');
    expect(parsed.pathname).toBe('/signalr');
    expect(parsed.searchParams.get('id')).toBe('tok-1');
    expect(parsed.searchParams.get('user')).toBe('000000');
    expect(parsed.searchParams.get('orgid')).toBe('org-top');
    expect(parsed.searchParams.get('appid')).toBe('newtouch.base.web');
    expect(
      buildHubWebSocketUrl('https://his.example.vn/signalr', 't', { user: 'u', orgId: 'o', appId: 'a' }),
    ).toContain('wss://his.example.vn/signalr?');
  });

  it('POST /api/thong-bao negotiate: identity từ session, trả hubUrl+token', async () => {
    vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () =>
      new Response(
        JSON.stringify({
          connectionId: 'cid',
          connectionToken: 'tok-9',
          negotiateVersion: 1,
          availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const res = await thongBaoPost(
      reqWithOperator('/api/thong-bao', withOrg, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(true);
    expect(body.connectionToken).toBe('tok-9');
    expect(body.hubUrl).toBe('http://127.0.0.1:5333/signalr');
    expect(body.user).toBe('000000');
    expect(body.orgId).toBe('org-top');
    const upstream = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(upstream.pathname).toBe('/signalr/negotiate');
    expect(upstream.searchParams.get('negotiateVersion')).toBe('1');
    expect(upstream.searchParams.get('user')).toBe('000000');
    expect(upstream.searchParams.get('orgid')).toBe('org-top');
  });

  it('POST /api/thong-bao negotiate thiếu org -> 403, không gọi hub', async () => {
    vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await thongBaoPost(
      reqWithOperator('/api/thong-bao', noOrg, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }),
    );
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('POST /api/thong-bao negotiate upstream hỏng -> 502, không token giả', async () => {
    vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('khong phai json', { status: 200 })));
    const res = await thongBaoPost(
      reqWithOperator('/api/thong-bao', withOrg, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }),
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.connectionToken).toBeUndefined();
  });
});
