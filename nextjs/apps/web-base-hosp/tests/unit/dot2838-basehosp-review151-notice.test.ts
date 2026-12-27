import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2838 review151 slice2 (Notice X-16/A081/A114/A115,
 * residual sau deploy dot-2833). Planning/Review (senior tu
 * approve, quy trinh 6 buoc): ra soat client/BFF ticket —
 * (1) parseNoticeNegotiateState chi chot DINH DANG ticket:
 * ticket het han (exp qua khu, BFF/proxy cap lai response cu)
 * hoac exp xa tuong lai (BFF lech spec cap ticket song dai,
 * pha TTL 120s) van duoc client noi hub; hub tu choi ->
 * onclose hen noi lai 12 lan voi cung loi deterministic, UI
 * "dang thu noi lai" keo dai thay vi fail-closed trung thuc
 * ngay. Fix: client chot cua so tuoi exp (now, now+150s]
 * nhu verify phia hub (TTL 120 + lech dong ho 30), ngoai cua
 * so -> null state. Moi lan connect/reconnect deu negotiate
 * lai nen ticket luon tuoi; 2 tab mint nonce rieng.
 * (2) BFF production thieu secret tra 502 IDENTITY_CONFIG
 * (loi cau hinh deterministic) nhung client coi moi 502 la
 * retryable -> hammer negotiate 12 lan. Fix: kind
 * IDENTITY_CONFIG la terminal, UI loi trung thuc + nut thu
 * cong ngay; UPSTREAM 502 van tu noi lai.
 * (3) BFF mint ticket TRUOC upstream negotiate (tran 10s) nen
 * ticket mat toi 10/120s tuoi truoc khi toi browser. Fix:
 * pre-check productionIdentitySecretError truoc upstream
 * (giu fail-closed khong cap token vo dung), mint sau khi
 * upstream thanh cong, ngay truoc response no-store.
 * Ticket chi nam trong JSON no-store + query WS hubticket,
 * khong console.log/URL trang/loi hien thi. Khong login,
 * khong gui notice that; probe truly-invalid ZZFAKE-NOT-EXIST
 * chi o validator thuan.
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

import { mintNoticeHubTicket } from '@/lib/notice-hub-ticket';
import {
  isNoticeHubTicketFresh,
  parseNoticeNegotiateState,
} from '@/lib/notice-realtime';
import {
  isRetryableNoticeStatus,
  isTerminalNoticeNegotiateKind,
} from '@/lib/notice-client';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const identity = { orgId: 'org-1', user: 'ZZFAKE-A', appId: 'newtouch.base.web' };
const NOW = 1_800_000_000_000;
const base = {
  ok: true,
  hubUrl: 'http://127.0.0.1:5333/signalr',
  connectionToken: 'token-1',
  user: identity.user,
  orgId: identity.orgId,
  appId: identity.appId,
};

afterEach(() => {
  delete process.env.BFF_SESSION_SECRET;
});

describe('dot2838 ticket tuoi/het han o client validator', () => {
  it('ticket tuoi trong cua so TTL+lech dong ho thi nhan, 2 tab nonce rieng', () => {
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    const t1 = mintNoticeHubTicket(identity, NOW) ?? '';
    const t2 = mintNoticeHubTicket(identity, NOW) ?? '';
    expect(t1).not.toBe(t2);
    expect(isNoticeHubTicketFresh(t1, NOW)).toBe(true);
    expect(isNoticeHubTicketFresh(t2, NOW + 119_000)).toBe(true);
    expect(
      parseNoticeNegotiateState({ ...base, hubTicket: t1 }, NOW)?.hubTicket,
    ).toBe(t1);
    // staged null van hop le (chua cau hinh secret ngoai production)
    expect(
      parseNoticeNegotiateState({ ...base, hubTicket: null }, NOW)?.hubTicket,
    ).toBeNull();
  });

  it('ticket het han hoac exp xa tuong lai bi fail-closed, khong noi hub', () => {
    process.env.BFF_SESSION_SECRET = 'x'.repeat(40);
    const ticket = mintNoticeHubTicket(identity, NOW) ?? '';
    // het han: now vuot exp (TTL 120s)
    expect(isNoticeHubTicketFresh(ticket, NOW + 121_000)).toBe(false);
    expect(
      parseNoticeNegotiateState({ ...base, hubTicket: ticket }, NOW + 121_000),
    ).toBeNull();
    // exp xa tuong lai: mint o moc +1 ngay, xet tai NOW
    const farFuture = mintNoticeHubTicket(identity, NOW + 86_400_000) ?? '';
    expect(isNoticeHubTicketFresh(farFuture, NOW)).toBe(false);
    expect(
      parseNoticeNegotiateState({ ...base, hubTicket: farFuture }, NOW),
    ).toBeNull();
    // probe truly-invalid
    for (const bad of ['ZZFAKE-NOT-EXIST', '', null, 42, Number.NaN]) {
      expect(isNoticeHubTicketFresh(bad as never, NOW)).toBe(false);
    }
    expect(isNoticeHubTicketFresh(ticket, Number.NaN)).toBe(false);
  });
});

describe('dot2838 IDENTITY_CONFIG terminal, UPSTREAM van retry', () => {
  it('kind cau hinh deterministic khong tu noi lai 12 lan', () => {
    expect(isTerminalNoticeNegotiateKind('IDENTITY_CONFIG')).toBe(true);
    for (const kind of ['UPSTREAM', 'RATE_LIMITED', 'ZZFAKE-NOT-EXIST', '', null, 42]) {
      expect(isTerminalNoticeNegotiateKind(kind as never)).toBe(false);
    }
    // 502 upstream van retryable theo status nhu cu
    expect(isRetryableNoticeStatus(502)).toBe(true);
    const component = read('src/components/NoticeRealtime.tsx');
    expect(component).toContain('isTerminalNoticeNegotiateKind');
    // ticket khong lo qua log/URL trang
    expect(component).not.toContain('console.');
    expect(component).not.toContain('location.search');
  });
});

describe('dot2838 BFF mint ticket, pre-check secret truoc upstream (dot-2897 mint truoc negotiate)', () => {
  it('thu tu route: productionIdentitySecretError < mint < fetch < response', () => {
    const route = read('src/app/api/thong-bao/route.ts');
    const preCheck = route.indexOf('productionIdentitySecretError()');
    const upstream = route.indexOf('fetch(negotiateUrl');
    const mint = route.indexOf('mintNoticeHubTicket(');
    expect(preCheck).toBeGreaterThan(-1);
    expect(preCheck).toBeLessThan(upstream);
    // dot-2897: mint truoc negotiate de rang hubticket.
    expect(mint).toBeLessThan(upstream);
    expect(route).toContain('IDENTITY_CONFIG');
    expect(route).toContain('no-store');
    expect(route).not.toContain('console.');
  });
});
