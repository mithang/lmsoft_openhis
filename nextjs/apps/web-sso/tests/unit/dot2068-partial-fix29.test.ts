import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { authTypeLabel, normalizeRegApp } from '@/lib/reg-apps';
import {
  buildTree, checkedIds, normalizeNotice, normalizeRole, normalizeShortcutMenu,
  normalizeSysLog, normalizeSysLogGrid, normalizeTreeNode, noticeStuLabel,
} from '@/lib/sso-admin-shared';
import { totalRowKey } from '@/lib/workspace-totals';

/**
 * dot-2068 partial-fix29 (residual verify63): alias đầu rác/trắng/
 * 'Infinity'/'NaN' chặn alias thật ở web-sso reg-apps + normalize
 * dùng chung (role organizeId tương đương orgs Base), WorkspaceClient
 * String(brxz ?? JSON.stringify(r)) làm row key rác/trùng.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2068 web-sso reg-apps alias rác không chặn alias thật', () => {
  it('authId/appId mảng/object/bool/trắng/Infinity lùi PascalCase thật', () => {
    const app = normalizeRegApp({
      authId: ['a1'], AuthId: ' a1 ', appId: { id: 'His.SSO' }, AppId: 'His.SSO',
      appName: '  ', AppName: ' SSO ', domain: true, Domain: 'sso.local',
      host: ['h'], Host: '127.0.0.1', authType: 'Infinity', AuthType: 1,
    });
    expect(app).toEqual({
      authId: 'a1', appId: 'His.SSO', appName: 'SSO',
      domain: 'sso.local', host: '127.0.0.1', authType: 1,
    });
    expect(normalizeRegApp({ authId: 'Infinity', appId: '-NaN', authType: Infinity }))
      .toMatchObject({ authId: '', appId: '', authType: null });
    // Tên 'Infinity' nguyên văn giữ (chỉ mã mới coi như thiếu), số không thành mã.
    expect(normalizeRegApp({ appName: 'Infinity', appId: 123 }).appName).toBe('Infinity');
    expect(normalizeRegApp({ appId: 123 }).appId).toBe('');
    expect(authTypeLabel(Infinity)).toBe('Không rõ');
    expect(authTypeLabel(NaN)).toBe('Không rõ');
  });
});

describe('dot-2068 web-sso sso-admin-shared alias rác', () => {
  it('shortcut/role: id/appId/code/organizeId rác lùi alias thật, px hữu hạn', () => {
    expect(normalizeShortcutMenu({
      id: ['m1'], Id: 'm1', appId: 'Infinity', AppId: 'CIS',
      menuName: ' ', MenuName: ' Đăng ký ', menuUrl: { href: '/x' }, MenuUrl: ' /a ',
      px: Infinity, Px: 2,
    })).toEqual({ id: 'm1', appId: 'CIS', menuName: 'Đăng ký', menuUrl: '/a', px: 2 });
    expect(normalizeRole({
      id: true, Id: 'r1', name: ['QT'], Name: 'Quản trị', code: 'NaN', Code: 'QT',
      description: ' ', Description: ' mô tả ', px: 'x', Px: 1,
      zt: ['1'], Zt: '1', organizeId: { id: 'org' }, OrganizeId: 'org1',
    })).toEqual({
      id: 'r1', name: 'Quản trị', code: 'QT', description: ' mô tả ',
      px: 1, zt: '1', organizeId: 'org1',
    });
    // zt số hữu hạn giữ hợp đồng cũ dot-530.
    expect(normalizeRole({ id: 'r1', zt: 1 }).zt).toBe('1');
  });

  it('tree/notice/syslog: mã rác thành vắng, nội dung nguyên văn, số hữu hạn', () => {
    expect(normalizeTreeNode({
      id: ['n1'], parentId: 'Infinity', text: ' Khoa ', value: { v: 1 },
      code: ['K1'], Code: 'K1', checkstate: Infinity, ex3: true, Ex3: 'org',
    })).toEqual({
      id: '', parentId: null, text: 'Khoa', value: null, code: 'K1',
      checkstate: 0, showcheck: false, isexpand: false, ex3: 'org',
    });
    expect(normalizeNotice({
      id: ' ', Id: 'n1', title: ['T'], Title: ' Tin ', content: '  nội dung  ',
      sendFrom: { a: 1 }, SendFrom: 'admin', noticeStu: Infinity, NoticeStu: 1,
      createTime: 'Infinity', CreateTime: '2026-01-01 00:00:00',
    })).toMatchObject({
      id: 'n1', title: 'Tin', content: '  nội dung  ', sendFrom: 'admin',
      noticeStu: 1, createTime: '2026-01-01 00:00:00',
    });
    expect(normalizeSysLog({
      id: [['1']], Id: 'l1', date: 'NaN', Date: '2026-01-01', account: ['a'], Account: 'admin',
      description: '  password=abc  ',
    })).toMatchObject({ id: 'l1', date: '2026-01-01', account: 'admin', description: '  password=***  ' });
    // dot-2164: đếm hỏng fail-closed, không lùi tổng giả.
    expect(() => normalizeSysLogGrid({ rows: [], total: Infinity, page: NaN, records: 'x' }))
      .toThrow('không đúng định dạng');
    expect(normalizeSysLogGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(noticeStuLabel(Infinity)).toBe('Không rõ');
  });

  it('buildTree không nuốt node thiếu/trùng id, checkedIds bỏ id trống', () => {
    const flat = [
      normalizeTreeNode({ id: 'org', text: 'BV' }),
      normalizeTreeNode({ id: ['x'], text: 'Rác 1', showcheck: true, checkstate: 1 }),
      normalizeTreeNode({ id: { x: 1 }, text: 'Rác 2', showcheck: true, checkstate: 1 }),
      normalizeTreeNode({ id: 'org', text: 'Trùng', parentId: 'org' }),
      normalizeTreeNode({ id: 'u1', parentId: 'org', text: 'A', showcheck: true, checkstate: 1 }),
    ];
    const tree = buildTree(flat);
    expect(tree.map((n) => n.text)).toEqual(['BV', 'Rác 1', 'Rác 2', 'Trùng']);
    expect(tree[0].children.map((n) => n.text)).toEqual(['A']);
    expect(checkedIds(flat)).toEqual(['u1']);
  });
});

describe('dot-2068 WorkspaceClient row key an toàn', () => {
  it('brxz rác/Infinity/trùng không thành khóa giả/trùng', () => {
    expect(totalRowKey({ brxz: ' BHYT ' }, 0)).toBe('BHYT-0');
    expect(totalRowKey({ brxz: 'BHYT' }, 1)).toBe('BHYT-1');
    expect(totalRowKey({ brxz: ['BHYT'] }, 2)).toBe('row-2');
    expect(totalRowKey({ brxz: { x: 1 } }, 3)).toBe('row-3');
    expect(totalRowKey({ brxz: true }, 4)).toBe('row-4');
    expect(totalRowKey({ brxz: 'Infinity' }, 5)).toBe('row-5');
    expect(totalRowKey({ brxz: Infinity }, 6)).toBe('row-6');
    expect(totalRowKey({}, 7)).toBe('row-7');
    const client = read('src/app/workspace/WorkspaceClient.tsx');
    expect(client).toContain('getRowKey={(r: TotalRow, i: number) => totalRowKey(r, i)}');
    expect(client).not.toContain('JSON.stringify(r)');
    // addApplication: AuthId trắng/Infinity không chặn alias/fallback thật.
    const api = read('src/lib/manage-api.ts');
    expect(api).toContain("pickIdentityText(raw, 'AuthId', 'authId')");
    expect(api).not.toContain('raw.AuthId ?? raw.authId');
  });
});
