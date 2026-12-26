import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildBaseEnvelope } from '@/lib/base-api';
import { verifyIdentityEnvelope } from '@/lib/session-identity-guard';
import { getOrAdoptSession } from '@/lib/session-adopt';
import {
  SESSION_COOKIE,
  createSession,
  destroySession,
  getSession,
  markSessionSsoChecked,
  refreshSessionCookieHeader,
  sessionAlive,
  sessionCookieValue,
  setSessionStoreClientForTests,
  updateSessionOperator,
} from '@/lib/session';

/**
 * dot-2827 (review149 slice3, X-04/X-09 residual session/BFF trust,
 * phạm vi src/lib/session*). Quy trình 6 bước, senior tự approve:
 * - Planning: đọc matrix (439 PASS/22 PARTIAL/77 SIGNED-OFF=461)
 *   + decisions-vn-group34 mục 4 + report r148 dot-2822 (identitySig
 *   v2 ràng action/payload/nonce, secret mạnh mọi môi trường).
 * - Review: residual đóng được bằng code trong session*:
 *   (1) destroyFamily tombstone tổ tiên nhưng không xóa record tổ
 *       tiên còn sống local — getSession/sessionAlive/refresh vẫn
 *       tin cache tombstoned (hydrate trả false nhưng guard vẫn gọi
 *       getSession), phiên tổ tiên sống tiếp sau logout hậu duệ.
 *   (2) production thiếu REDIS_URL (store unavailable) hydrate
 *       fail-closed nhưng đường sync getSession/alive/refresh vẫn
 *       tin cache in-memory; createSession sync (không qua bản
 *       persisted) vẫn mint ở production thiếu secret/Redis —
 *       fail-closed chỉ ở wrapper, caller tương lai lách được.
 *   (3) signed-only (secret mạnh): predecessor trình bare-UUID
 *       (cookie trước migration) bị resolvePresented loại nên phiên
 *       adopt/login mint thay mất lineage — logout trình id bare cũ
 *       không hủy được hậu duệ signed. Bare-UUID chỉ dùng cho
 *       lineage/destroy (như resolveDestroyableSessionId dot-2817),
 *       không tin danh tính từ nó.
 *   (4) verifyIdentityEnvelope chỉ chốt trùng khóa sig/nonce:
 *       khóa identity trùng khác hoa-thường (UserCode/OrganizeID/
 *       Timestamp...) lọt — backend .NET bind không phân biệt
 *       hoa-thường là mơ hồ danh tính; OrganizeId đệm trắng/ký tự
 *       điều khiển trong identity cũng lọt hợp đồng verify dù
 *       identityFromOperator đã trim/gỡ (dot-2822/2801).
 * - Quyết định senior: fail-closed tại nguồn session (tombstone +
 *   unavailable + mint production), lineage bare-UUID, hợp đồng
 *   verify đúng 1 khóa cho mọi trường envelope + identity sạch.
 *   Không đổi hành vi dev/test memory, không nới signed-only.
 * - Testing: FAIL-on-base -> PASS, targeted + eslint, 0 login/DB.
 */

const OP = { userCode: '000000', userName: 'Quản trị', topOrganizeId: 'org-1' };
const STRONG = 'dot2827-secret-du-dai-32-ky-tu-tro-len';
const NOW = new Date('2026-12-26T22:57:00+07:00');
const minted: string[] = [];

function mint(
  origin: 'sso' | 'direct' = 'direct',
  lineage?: Parameters<typeof createSession>[2],
) {
  const session = createSession(OP as never, origin, lineage);
  minted.push(session.id);
  return session;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('REDIS_URL', '');
  setSessionStoreClientForTests(undefined);
});

afterEach(() => {
  for (const id of minted.splice(0)) destroySession(sessionCookieValue(id));
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('dot2827 tombstone tổ tiên fail-closed đường sync (X-04)', () => {
  it('logout hậu duệ: record tổ tiên còn cache không còn được tin', async () => {
    const ancestor = mint('sso');
    const descendant = mint('sso', { predecessorId: ancestor.id });
    destroySession(descendant.id, { tombstone: true });
    expect(sessionAlive(ancestor.id)).toBe(false);
    expect(refreshSessionCookieHeader(ancestor.id)).toBeNull();
    expect(markSessionSsoChecked(ancestor.id)).toBe(false);
    expect(updateSessionOperator(ancestor.id, OP as never)).toBe(false);
    expect(getSession(ancestor.id)).toBeNull();
    const req = {
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE ? { value: ancestor.id } : undefined,
      },
    };
    expect(await getOrAdoptSession(req)).toBeNull();
  });
});

describe('dot2827 production fail-closed tại nguồn session (X-04/X-09)', () => {
  it('production thiếu REDIS_URL: cache in-memory không được tin', () => {
    const session = mint();
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('REDIS_URL', '');
    const signed = sessionCookieValue(session.id);
    expect(sessionAlive(signed)).toBe(false);
    expect(refreshSessionCookieHeader(signed)).toBeNull();
    expect(getSession(signed)).toBeNull();
  });

  it('createSession sync không mint ở production thiếu secret hoặc Redis', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('REDIS_URL', '');
    const noSecret = mint();
    expect(noSecret.expiresAt).toBeLessThanOrEqual(Date.now());
    expect(getSession(noSecret.id)).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const noRedis = mint();
    expect(noRedis.expiresAt).toBeLessThanOrEqual(Date.now());
    expect(getSession(sessionCookieValue(noRedis.id))).toBeNull();
  });
});

describe('dot2827 lineage predecessor bare-UUID signed-only (X-04)', () => {
  it('adopt trình cookie bare cũ: logout id bare hủy cả hậu duệ signed', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const ancestor = mint('sso');
    // Cookie jar cũ trình bare-UUID (trước migration ký dot-2813);
    // danh tính phiên mới do SSO/login verify riêng, bare chỉ lineage.
    const descendant = mint('sso', { predecessorId: ancestor.id });
    expect(getSession(sessionCookieValue(descendant.id))?.userCode).toBe('000000');
    destroySession(ancestor.id, { tombstone: true });
    expect(getSession(sessionCookieValue(descendant.id))).toBeNull();
  });

  it('ancestors bare-UUID truyền tường minh vẫn vào lineage', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const ancestor = mint('sso');
    const predecessor = mint('sso');
    const descendant = mint('sso', {
      predecessorId: sessionCookieValue(predecessor.id),
      ancestors: [ancestor.id],
    });
    destroySession(ancestor.id, { tombstone: true });
    expect(getSession(sessionCookieValue(descendant.id))).toBeNull();
  });
});

describe('dot2827 verifyIdentityEnvelope chốt mọi khóa envelope (X-09)', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
  });

  it('khóa identity trùng khác hoa-thường bị chặn như sig/nonce', () => {
    const env = buildBaseEnvelope(
      { keyword: 'abc' },
      'tok',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      NOW,
      'SysUser_GetGridJson',
    );
    expect(verifyIdentityEnvelope(env, 'SysUser_GetGridJson')).toBe(true);
    for (const dup of [
      { UserCode: '999999' },
      { USERNAME: 'Kẻ khác' },
      { OrganizeID: 'org-khac' },
      { TIMESTAMP: env.Timestamp },
      { TokenTYPE: 'base.api' },
    ]) {
      expect(
        verifyIdentityEnvelope({ ...env, ...dup }, 'SysUser_GetGridJson'),
      ).toBe(false);
    }
  });

  it('OrganizeId đệm trắng / identity ký tự điều khiển không qua verify', () => {
    const paddedOrg = buildBaseEnvelope(
      {},
      'tok',
      { userCode: '000000', userName: 'Quản trị' },
      ' org-1 ',
      NOW,
      'SysUser_GetGridJson',
    );
    expect(verifyIdentityEnvelope(paddedOrg, 'SysUser_GetGridJson')).toBe(false);
    const control = buildBaseEnvelope(
      {},
      'tok',
      { userCode: '000\u0000000', userName: 'Quản trị' },
      'org-1',
      NOW,
      'SysUser_GetGridJson',
    );
    expect(verifyIdentityEnvelope(control, 'SysUser_GetGridJson')).toBe(false);
    const bidi = buildBaseEnvelope(
      {},
      'tok',
      { userCode: '000000', userName: 'Quản\u202e trị' },
      'org-1',
      NOW,
      'SysUser_GetGridJson',
    );
    expect(verifyIdentityEnvelope(bidi, 'SysUser_GetGridJson')).toBe(false);
  });
});
