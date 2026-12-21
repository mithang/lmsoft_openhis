import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { menuPayloadState } from '@/lib/menu';

/**
 * dot-2134 partial-fix88: CIS RealMenu đồng bộ menuPayloadState
 * or/pds/emr dot-2133, giữ semantics CIS. Spec BFF GET /api/menu:
 * {ok:true, data:{nodes:MenuNode[], total:nodes.length,
 * appId:string, organizeId:string|null, organizeName:string|null}}
 * (BaseAPI GetMenuListbyAppId, BFF normalizeMenuNode).
 * Trước: guard ok===true + nodes mảng + safeCount(total,
 * nodes.length) — total 999/'12' hiện đếm giả, 1 node rác
 * (null/thiếu id/name) ném vỡ cả cây ở RealMenuTree,
 * organizeId/organizeName object lọt cast trần.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const node = (id: string, name: string) => ({ id, name, parentId: null, urlAddress: null, px: null, zt: '1' });

describe('dot-2134 CIS menuPayloadState', () => {
  it('data sai shape -> null (fail-closed, không rỗng giả)', () => {
    expect(menuPayloadState(null)).toBeNull();
    expect(menuPayloadState(undefined)).toBeNull();
    expect(menuPayloadState('x')).toBeNull();
    expect(menuPayloadState([])).toBeNull();
    expect(menuPayloadState({})).toBeNull();
    expect(menuPayloadState({ nodes: 'x', total: 1 })).toBeNull();
    expect(menuPayloadState({ nodes: null, total: 0 })).toBeNull();
  });

  it('giữ node thật nguyên văn, total đếm node thật (0 rỗng thật vẫn 0)', () => {
    const s = menuPayloadState({
      nodes: [node('a', 'Trang chu'), node('b', 'Danh muc')],
      total: 2,
      appId: 'CIS',
      organizeId: 'org-1',
      organizeName: 'Benh vien mau',
    });
    expect(s?.total).toBe(2);
    expect(s?.nodes.map((n) => n.name)).toEqual(['Trang chu', 'Danh muc']);
    expect(s?.organizeName).toBe('Benh vien mau');
    expect(menuPayloadState({ nodes: [], total: 0, appId: 'CIS', organizeId: null, organizeName: null })).toEqual({
      nodes: [],
      total: 0,
      appId: 'CIS',
      organizeId: null,
      organizeName: null,
    });
  });

  it('total rác/không khớp không thành đếm giả (hết safeCount tin total trần)', () => {
    for (const total of ['2', '12', {}, -1, 1.5, 999, 0, Number.NaN]) {
      expect(menuPayloadState({ nodes: [node('a', 'A')], total })?.total).toBe(1);
    }
  });

  it('lọc node rác riêng, giữ semantics CIS normalizeMenuNode', () => {
    const s = menuPayloadState({
      nodes: [
        null,
        1,
        'x',
        [],
        { name: 'Thieu id' },
        { id: 'thieu-name' },
        // CIS dot-1640: id số hữu hạn -> chuỗi, không lọc như or/pds/emr.
        { id: 7, name: 'Id so' },
        // CIS dot-1662/1756: name object -> rỗng (hiện —), không vỡ menu.
        { id: 'x', name: {} },
        node('ok', 'OK'),
      ],
      total: 9,
      appId: {},
      organizeId: '  ',
      organizeName: { x: 1 },
    });
    expect(s?.nodes.map((n) => n.id)).toEqual(['7', 'x', 'ok']);
    expect(s?.nodes.map((n) => n.name)).toEqual(['Id so', '', 'OK']);
    expect(s?.total).toBe(3);
    expect(s?.appId).toBe('');
    expect(s?.organizeId).toBeNull();
    expect(s?.organizeName).toBeNull();
  });

  it('RealMenu: envelope ok!==true + state, hết cast/safeCount trần', () => {
    const src = read('src/components/RealMenu.tsx');
    expect(src).toContain('const state = menuPayloadState(json?.data);');
    expect(src).toContain('if (!res.ok || json?.ok !== true || !state)');
    expect(src).toContain('if (!cancelled) setPayload(state);');
    expect(src).not.toContain('safeCount(json.data.total');
    expect(src).not.toContain('...json.data');
    expect(src).not.toContain('interface MenuPayload');
    // orgStatusLabel/title GUID đầy đủ dot-2047 giữ nguyên.
    expect(src).toContain('title={payload.organizeId ?? undefined}');
    expect(src).toContain('orgStatusLabel(payload.organizeName, payload.organizeId)');
  });
});
