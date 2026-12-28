import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

/**
 * dot-2845 review152 slice3 (A081/A114/A115, X-16 da promote
 * r151 ticket 2 phien). Checklist goc Notice/Home Notice vs
 * Next (docs/notice-actions-matrix.md), senior tu approve:
 * (1) A081 Home/Notice: goc auth redirect + ViewBag user/org
 *     -> hub qs; view chat an danh hub localhost:55144 chet,
 *     gui hardcode user/org/message bo qua textarea. Next
 *     /thong-bao superset MsgQueue + realtime + gui that,
 *     nhung deep-link/menu Sys_Module /Home/Notice chua co
 *     trong bang legacy redirect (4 action Home khac da co)
 *     -> bookmark/menu cu 404. Fix: them mapping A081.
 * (2) A114 Notice/Get: broadcast showMessage khong auth da
 *     tat o HOSP.API (410 dot-2833), hub method broadcast
 *     client-goi luon HubException; client Next van render
 *     showMessage/add* kem nhan "chua xac thuc" — be mat
 *     gia mao con sot sau khi backend da dong. Fix: client
 *     chi render sendToUser da xac thuc qua
 *     toVerifiedNoticeRealtimeMessage, target khac bo han.
 * (3) A115 SendNoticeToUser: giu nguyen duong co auth BFF ->
 *     HOSP.API [DefaultAuthorize], org tu session, ack
 *     trung thuc khong khang dinh da nhan (khoa lai o day).
 * Probe truly-invalid ZZFAKE-NOT-EXIST chi o validator thuan,
 * khong whitespace quanh ma that, khong login/gui notice that.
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

import { resolveLegacyRedirect } from '@/lib/legacy-route-redirects';
import { toVerifiedNoticeRealtimeMessage } from '@/lib/notice-realtime';
import { parseNoticeSendBody } from '@/lib/notice-send';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const repoRead = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

describe('dot2845 A081 legacy /Home/Notice -> /thong-bao', () => {
  it('GET/HEAD khong phan biet hoa thuong, POST/segment thua fail-closed', () => {
    expect(resolveLegacyRedirect('/Home/Notice', 'GET')).toBe('/thong-bao');
    expect(resolveLegacyRedirect('/home/notice/', 'HEAD')).toBe('/thong-bao');
    expect(resolveLegacyRedirect('/Home/Notice', 'POST')).toBeNull();
    expect(resolveLegacyRedirect('/Home/Notice/ZZFAKE-NOT-EXIST', 'GET')).toBeNull();
    // 4 action Home ke ben khong doi
    expect(resolveLegacyRedirect('/Home/Index', 'GET')).toBe('/');
    expect(resolveLegacyRedirect('/Home/UserOrgChoose', 'GET')).toBe('/chon-co-so');
  });

  it('goc A081 auth+ViewBag, Next requireOperator+3 component', () => {
    const home = repoRead(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Controllers/HomeController.cs',
    );
    expect(home).toContain('public IActionResult Notice()');
    expect(home).toContain('ViewBag.UserCode = opr.UserCode');
    expect(home).toContain('ViewBag.OrganizeId = opr.OrganizeId');
    const page = read('src/app/thong-bao/page.tsx');
    expect(page).toContain('requireOperator()');
    expect(page).toContain('NoticeCenter');
    expect(page).toContain('NoticeRealtime');
    expect(page).toContain('NoticeSendForm');
    // dich redirect la page that
    expect(existsSync(join(process.cwd(), 'src/app/thong-bao/page.tsx'))).toBe(true);
  });
});

describe('dot2845 A114 broadcast khong auth da tat, client khong render', () => {
  it('chi sendToUser qua duoc, showMessage/add*ZZFAKE bi bo han', () => {
    expect(
      toVerifiedNoticeRealtimeMessage({
        type: 1,
        target: 'sendToUser',
        arguments: ['Noi dung that'],
      }),
    ).toEqual({ target: 'sendToUser', text: 'Noi dung that' });
    for (const target of [
      'showMessage',
      'addNewMessageToPage',
      'addContosoChatMessageToPage',
      'broadcastMessage',
      'addChatMessage',
      'ZZFAKE-NOT-EXIST',
    ]) {
      expect(
        toVerifiedNoticeRealtimeMessage({
          type: 1,
          target,
          arguments: ['nick,ZZFAKE-NOT-EXIST,2026-12-27', 'ZZFAKE-NOT-EXIST'],
        }),
        target,
      ).toBeNull();
    }
    expect(toVerifiedNoticeRealtimeMessage(null)).toBeNull();
    expect(
      toVerifiedNoticeRealtimeMessage({
        type: 1,
        target: 'sendToUser',
        arguments: ['   '],
      }),
    ).toBeNull();
  });

  it('API getmsg 410 + hub broadcast deny; component khong nhan chua xac thuc', () => {
    const api = repoRead(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/NoticeController.cs',
    );
    expect(api).toContain('StatusCode(410');
    expect(api).not.toContain('Clients.All.SendAsync("showMessage"');
    const hub = repoRead(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Hubs/NoticeHub.cs',
    );
    expect(hub).toContain('BroadcastDenied()');
    const component = read('src/components/NoticeRealtime.tsx');
    expect(component).toContain('toVerifiedNoticeRealtimeMessage');
    expect(component).not.toContain('Chưa xác thực nguồn');
  });
});

describe('dot2845 A115 send co auth + checklist doc', () => {
  it('validator truly-invalid, hop le giu csv dedupe', () => {
    expect(
      parseNoticeSendBody({ user: 'ZZFAKE-A,ZZFAKE-A', message: 'Xin chao' }),
    ).toMatchObject({ ok: true, user: 'ZZFAKE-A' });
    for (const bad of [
      { user: 'ZZFAKE-NOT-EXIST,', message: 'x' },
      { user: 'ZZFAKE NOT EXIST', message: 'x' },
      { user: 'ZZFAKE-NOT-EXIST', message: '   ' },
      { user: 'ZZFAKE-NOT-EXIST', message: 'x', orgid: 'ZZFAKE-NOT-EXIST' },
    ]) {
      expect(parseNoticeSendBody(bad).ok).toBe(false);
    }
    const api = repoRead(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/NoticeController.cs',
    );
    expect(api).toContain('[DefaultAuthorize]');
    expect(api).toContain('SendAsync("sendToUser", req.message)');
    const route = read('src/app/api/hosp/notice/route.ts');
    expect(route).toContain('sessionOrganizeId(operator)');
    expect(route).toContain('sendNoticeToUser(orgId, parsed.user');
  });

  it('checklist 3 action ghi du quyet dinh superset/retired + live r151', () => {
    const doc = read('docs/notice-actions-matrix.md');
    for (const id of ['A081', 'A114', 'A115', 'X-16']) {
      expect(doc).toContain(id);
    }
    expect(doc).toContain('/Home/Notice');
    expect(doc).toContain('410');
    expect(doc).toContain('sendToUser');
    expect(doc).toContain('ZZFAKE-NOT-EXIST');
  });
});
