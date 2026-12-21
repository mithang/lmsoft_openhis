import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { resolveAdoptTarget } from '@/lib/adopt-target';
import { clearSessionCookieHeader, sessionCookieHeader } from '@/lib/session';
import { SSO_ADMIN_ACTIONS, stripIdentityParams } from '@/lib/sso-admin';
import {
  normalizeNotice, normalizeRole, normalizeShortcutMenu, normalizeSysLog,
  normalizeTreeNode, redactLogDescription,
} from '@/lib/sso-admin-shared';

/**
 * dot-530 — khóa 6 sửa production theo CARRY dot-518 (web-sso BFF).
 * Text-only round: không upstream/Redis/login thật. Kỳ vọng khi merge
 * cùng dot-518: 6 CARRY của dot518 đỏ -> xanh, phần còn lại giữ xanh.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = (rel: string) => readFileSync(join(appRoot, 'src', rel), 'utf8');

describe('dot530 (1) apps/[appId] decode hỏng -> 400', () => {
  it('decodeURIComponent nằm trong try, catch trả 400 trước upstream', () => {
    const h = src('app/api/apps/[appId]/route.ts');
    const handler = h.slice(h.search(/export async function GET/));
    expect(handler.indexOf('try {')).toBeGreaterThanOrEqual(0);
    expect(handler.indexOf('try {')).toBeLessThan(handler.indexOf('decodeURIComponent'));
    expect(handler.indexOf('status: 401')).toBeLessThan(handler.indexOf('decodeURIComponent'));
    expect(handler.indexOf('status: 400')).toBeLessThan(handler.indexOf('getAppDetail('));
    expect(handler).toContain('.trim()');
  });
});

describe('dot530 (2) sso-admin body/params -> 400, appId chỉ string', () => {
  it('guard body null/mảng + params plain-object, không String(params.*)', () => {
    const h = src('app/api/quan-tri/sso-admin/route.ts');
    const handler = h.slice(h.search(/export async function POST/));
    expect(handler).toContain('Array.isArray(body)');
    expect(handler).toContain('Array.isArray(body.params)');
    expect(handler).not.toMatch(/String\(params\./);
    expect(handler).toContain("typeof v === 'string'");
    // Thứ tự khóa cứng giữ nguyên: 401 -> parse -> manage -> allowlist -> upstream.
    const order = [
      'status: 401', 'req.json()',
      "body.action === 'AddApplication' || body.action === 'DelApplication'",
      'isSsoAdminAction(body.action)', 'status: 403',
      'callSsoAdmin(operator, body.action, gridParams)',
    ].map((needle) => handler.indexOf(needle));
    expect(order.every((idx) => idx >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(SSO_ADMIN_ACTIONS).toHaveLength(25);
  });
});

describe('dot530 (3) strip identity case-variant/prototype khỏi Data', () => {
  it('bỏ mọi case identity + __proto__/constructor, giữ nghiệp vụ + nested', () => {
    const params = JSON.parse(
      '{"UserCode":"evil","USERCODE":"evil","IsRoot":true,"isroot":true,'
      + '"userId":"evil","TopOrganizeId":"evil","organizeId":"evil",'
      + '"roleIdList":["evil"],"__proto__":{"polluted":1},"constructor":"evil",'
      + '"keyword":"abc","keyValue":"k1","AppId":"His.CIS","appId":"His.CIS",'
      + '"module":{"OrganizeId":"org-1","Name":"Menu"}}',
    ) as Record<string, unknown>;
    const clean = stripIdentityParams(params);
    expect(Object.keys(clean).sort()).toEqual(
      ['AppId', 'appId', 'keyValue', 'keyword', 'module'],
    );
    expect(clean.module).toEqual({ OrganizeId: 'org-1', Name: 'Menu' });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(JSON.stringify(clean)).not.toContain('evil');
  });

  it('callSsoAdmin strip trước spread identity, envelope không đổi', () => {
    const text = src('lib/sso-admin.ts');
    expect(text).toContain('params = stripIdentityParams(params);');
    expect(text).toContain('const data = { ...params, ...ssoAdminIdentity(full) }');
    expect(text.indexOf('stripIdentityParams(params)'))
      .toBeLessThan(text.indexOf('const data ='));
  });
});

describe('dot530 (4) normalize strict + redact JSON/Bearer', () => {
  it('mảng lồng/object/bool -> null/rỗng; string + số thật giữ nguyên', () => {
    expect(normalizeShortcutMenu({ id: '1', appId: [['CIS']], menuUrl: { href: '/x' } }).appId).toBeNull();
    expect(normalizeShortcutMenu({ id: [['1']], menuName: { x: 1 } }).id).toBe('');
    expect(normalizeShortcutMenu({ id: 7, menuName: 'Menu', appId: 'CIS', px: 2 }))
      .toEqual({ id: '7', appId: 'CIS', menuName: 'Menu', menuUrl: null, px: 2 });
    expect(normalizeRole({ id: 'r1', code: [['QT']], organizeId: { id: 'org' }, zt: 1 }).code).toBeNull();
    expect(normalizeRole({ id: 'r1', zt: 1 }).zt).toBe('1');
    expect(normalizeTreeNode({ id: 'n1', parentId: [['p']], value: { v: 1 }, ex3: true }).parentId).toBeNull();
    expect(normalizeTreeNode({ id: 'n1', parentId: 'p0', value: 'v1' }).parentId).toBe('p0');
    expect(normalizeNotice({ id: 'n1', content: [['x']], createTime: { t: 1 } }).content).toBeNull();
    const log = normalizeSysLog({ Id: [['1']], Account: { a: 1 }, Description: [['x']] });
    expect(log.id).toBe('');
    expect(log.account).toBeNull();
    expect(log.description).toBeNull();
  });

  it('redact che JSON + Authorization Bearer, giữ format cũ + PublicKeyToken', () => {
    expect(redactLogDescription('{"password":"abc123"}')).toBe('{"password":"***"}');
    expect(redactLogDescription('{"token": "abc123"}')).toBe('{"token": "***"}');
    expect(redactLogDescription("{'secret':'abc123'}")).not.toContain('abc123');
    expect(redactLogDescription('Authorization: Bearer abc.def.ghi'))
      .toBe('Authorization: Bearer ***');
    expect(redactLogDescription('password=abc123 xong')).toBe('password=*** xong');
    expect(redactLogDescription('Password : abc123')).toBe('Password : ***');
    expect(redactLogDescription('Bearer abc123')).toBe('Bearer ***');
    expect(redactLogDescription('PublicKeyToken=null')).toBe('PublicKeyToken=null');
    expect(redactLogDescription(null)).toBeNull();
  });
});

describe('dot530 (5) clear-cookie Secure production', () => {
  it('production có Secure như set-cookie, development không', () => {
    try {
      vi.stubEnv('NODE_ENV', 'production');
      expect(clearSessionCookieHeader()).toContain('; Secure');
      expect(clearSessionCookieHeader()).toContain('Max-Age=0');
      expect(sessionCookieHeader('sid', Date.now() + 1000)).toContain('; Secure');
      vi.stubEnv('NODE_ENV', 'development');
      expect(clearSessionCookieHeader()).not.toContain('Secure');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe('dot530 (6) adopt target control chars + LoginForm sanitize', () => {
  it('CRLF/NUL/tab/DEL ở bất kỳ vị trí -> /, path hợp lệ giữ nguyên', () => {
    for (const bad of [
      '/\r\nLocation: https://evil.example', '/\n/evil', '/\0/evil',
      '/\t/evil', '/workspace\u007f', '/\u000b/evil', '//evil.example',
      'https://evil.example', '/\\evil.example', '', null, undefined,
    ]) {
      expect(resolveAdoptTarget(bad), JSON.stringify(bad)).toBe('/');
    }
    expect(resolveAdoptTarget('/')).toBe('/');
    expect(resolveAdoptTarget('/workspace')).toBe('/workspace');
    expect(resolveAdoptTarget('/quan-tri/menu?x=1')).toBe('/quan-tri/menu?x=1');
  });

  it('LoginForm dùng helper thuần adopt-target, không push thô/không sso-adopt', () => {
    const form = src('components/LoginForm.tsx');
    expect(form).toContain("from '@/lib/adopt-target'");
    expect(form).toContain('router.push(resolveAdoptTarget(searchParams.get(');
    expect(form).not.toContain("router.push(searchParams.get('next') ?? '/')");
    expect(form).not.toContain('sso-adopt');
    // sso-adopt re-export để import cũ (route adopt, test dot518) không đổi.
    expect(src('lib/sso-adopt.ts')).toContain('export { resolveAdoptTarget };');
  });
});
