import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { menuPayloadState } from '@/lib/menu';

/**
 * dot-2133 partial-fix87: RealMenu setPayload(json.data) trần +
 * envelope !json?.ok truthy (mẫu CIS RealMenu dot-1619/2047,
 * drugDictPageState dot-2129). Spec BFF GET /api/menu:
 * {ok:true, data:{nodes:MenuNode[], total:nodes.length,
 * appId:string, organizeId:string|null, organizeName:string|null}}.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const node = (id: string, name: string) => ({ id, name, parentId: null, urlAddress: null, px: null, zt: '1' });

describe('dot-2133 menuPayloadState', () => {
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
      appId: 'OR',
      organizeId: 'org-1',
      organizeName: 'Benh vien mau',
    });
    expect(s?.total).toBe(2);
    expect(s?.nodes.map((n) => n.name)).toEqual(['Trang chu', 'Danh muc']);
    expect(s?.organizeName).toBe('Benh vien mau');
    expect(menuPayloadState({ nodes: [], total: 0, appId: 'OR', organizeId: null, organizeName: null })).toEqual({
      nodes: [],
      total: 0,
      appId: 'OR',
      organizeId: null,
      organizeName: null,
    });
  });

  it('total rác/không khớp không thành đếm giả', () => {
    for (const total of ['2', {}, -1, 1.5, 999, 0, Number.NaN]) {
      expect(menuPayloadState({ nodes: [node('a', 'A')], total })?.total).toBe(1);
    }
  });

  it('lọc node rác riêng, không vỡ cả menu; field rác -> null/rỗng', () => {
    const s = menuPayloadState({
      nodes: [null, 1, 'x', [], { id: 1, name: 'A' }, { id: 'x', name: {} }, node('ok', 'OK')],
      total: 7,
      appId: {},
      organizeId: '  ',
      organizeName: { x: 1 },
    });
    expect(s?.nodes.map((n) => n.id)).toEqual(['ok']);
    expect(s?.total).toBe(1);
    expect(s?.appId).toBe('');
    expect(s?.organizeId).toBeNull();
    expect(s?.organizeName).toBeNull();
  });

  it('RealMenu: envelope ok===true + state, hết setPayload trần', () => {
    const src = read('src/components/RealMenu.tsx');
    expect(src).toContain('res.ok && json?.ok === true ? menuPayloadState(json.data) : null');
    expect(src).toContain('if (!cancelled) setPayload(state);');
    expect(src).not.toContain('setPayload(json.data)');
    expect(src).not.toContain('!json?.ok ||');
  });
});
