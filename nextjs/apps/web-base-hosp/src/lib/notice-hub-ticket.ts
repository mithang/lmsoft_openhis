import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  identitySigningSecret,
  identityVerificationSecrets,
} from '@/lib/env';
import {
  canonicalNoticeHubKeyPart,
  isValidNoticeHubTicketFormat,
} from '@/lib/notice-realtime';

/**
 * dot-2833 (review150 X-16/A081/A114/A115): hub ticket
 * BFF->SignalR. Hub goc khong auth: ai biet URL /signalr cung
 * tu khai user/orgid mao danh nhan thong bao người khác.
 * BFF (da xac thuc session) mint ticket HMAC-SHA256 ngan han
 * rang orgId+user+appId+exp+nonce bang BFF_SESSION_SECRET
 * (identitySigningSecret: chi secret tường minh >=32, khong
 * mac dinh dev), domain separation rieng. Backend NoticeHub
 * verify cung canonical khi env NOTICE_HUB_TICKET_SECRET dat
 * cung gia tri secret (parent dat env 2 phía khi deploy;
 * chua dat thi staged legacy + identity fail-closed o hub).
 * Ticket lo cho chinh browser cua người dung, TTL 120s, chi
 * dung được cho dung identity da ky — replay trong TTL chi
 * noi lai dung phien cua chinh ho (tran connection/user o
 * hub). Server-only: khong import tu client component.
 */
export const NOTICE_HUB_TICKET_TTL_MS = 120_000;
const NOTICE_HUB_TICKET_DOMAIN = 'ohis-next-notice-hub:base-hosp:v1';

export interface NoticeHubTicketIdentity {
  orgId: string;
  user: string;
  appId: string;
}

function canonicalTicketPayload(
  identity: NoticeHubTicketIdentity,
  expSec: number,
  nonce: string,
): string {
  const parts = [
    NOTICE_HUB_TICKET_DOMAIN,
    identity.orgId,
    identity.user,
    identity.appId,
    String(expSec),
    nonce,
  ];
  return parts.map((part) => `${part.length}:${part}`).join('|');
}

function signTicket(
  secret: string,
  identity: NoticeHubTicketIdentity,
  expSec: number,
  nonce: string,
): string {
  return createHmac('sha256', secret)
    .update(canonicalTicketPayload(identity, expSec, nonce))
    .digest('base64url');
}

/**
 * Mint ticket; null khi chua cau hinh secret hop le (caller
 * quyet staged hay fail-closed production) hoac identity hong
 * (khong ky danh tinh khong canonical: org/user qua
 * canonicalNoticeHubKeyPart, appId cung chuan khoa hub).
 */
export function mintNoticeHubTicket(
  identity: NoticeHubTicketIdentity,
  nowMs: number = Date.now(),
): string | null {
  const secret = identitySigningSecret();
  if (!secret || !Number.isFinite(nowMs) || nowMs <= 0) return null;
  if (!identity || typeof identity !== 'object') return null;
  const orgId = canonicalNoticeHubKeyPart(identity.orgId);
  const user = canonicalNoticeHubKeyPart(identity.user);
  const appId = canonicalNoticeHubKeyPart(identity.appId);
  if (!orgId || !user || !appId) return null;
  const expSec = Math.floor((nowMs + NOTICE_HUB_TICKET_TTL_MS) / 1000);
  const nonce = randomBytes(16).toString('base64url');
  const sig = signTicket(secret, { orgId, user, appId }, expSec, nonce);
  return `v1.${expSec}.${nonce}.${sig}`;
}

/**
 * Verify ticket (hop dong cho backend/test 2 phien): dinh
 * dang, han (khong qua TTL + lệch dong ho 30s o exp tương
 * lai xa), chu ky timing-safe dung identity. Moi sai lệch
 * fail-closed false, khong fallback identity khác.
 */
export function verifyNoticeHubTicket(
  ticket: unknown,
  identity: NoticeHubTicketIdentity,
  nowMs: number = Date.now(),
): boolean {
  // dot-2890: verify chap nhan secret hien tai + PREVIOUS hop le
  // trong cua so rotation (mint van chi ky hien tai); PREVIOUS
  // hong la loi cau hinh fail-closed.
  const secrets = identityVerificationSecrets();
  if (!secrets || !Number.isFinite(nowMs)) return false;
  if (!isValidNoticeHubTicketFormat(ticket)) return false;
  if (!identity || typeof identity !== 'object') return false;
  const orgId = canonicalNoticeHubKeyPart(identity.orgId);
  const user = canonicalNoticeHubKeyPart(identity.user);
  const appId = canonicalNoticeHubKeyPart(identity.appId);
  if (!orgId || !user || !appId) return false;
  const [, expRaw, nonce, sig] = ticket.split('.');
  const expSec = Number(expRaw);
  const nowSec = Math.floor(nowMs / 1000);
  if (!Number.isInteger(expSec) || expSec < nowSec) return false;
  if (expSec > nowSec + NOTICE_HUB_TICKET_TTL_MS / 1000 + 30) return false;
  const a = Buffer.from(sig);
  let matched = false;
  for (const secret of secrets) {
    const expected = signTicket(secret, { orgId, user, appId }, expSec, nonce);
    const b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) matched = true;
  }
  return matched;
}
