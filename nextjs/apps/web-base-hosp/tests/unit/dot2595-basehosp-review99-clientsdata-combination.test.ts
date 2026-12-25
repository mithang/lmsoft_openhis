import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ClientsDataConflictError,
  normalizeMenuRows,
  parseMenuPreloadParam,
} from '@/lib/clients-data';
import { validateCombinationRead } from '@/lib/combination-read';

/**
 * dot-2595 review99 slice2 (A020/A021/A296):
 * - A020: gốc GetMenuListByTopOrg lọc zt="1" && Target != subpage
 *   (SysModuleDmnService.cs:47); schema menu cho zt='0'/target=
 *   'subpage' qua (cột hợp lệ) nên upstream lệch spec thì node vô
 *   hiệu/subpage hiện trong authorizeMenu như menu thật. BFF
 *   fail-closed tại normalizeMenuRows. ?preload rác/trùng lệch bị
 *   route nuốt thành không-preload 200 thiếu dataItems lặng.
 * - A021: keyword lưới hệ thống/danh mục + gjybdm/pzwh/ypmc lưới
 *   BHYT vào LIKE '%'+@x+'%' không escape (SysMedicineDmnService
 *   GetPaginationListdm/Mldzxx/GetYpypxxlist/GetYbclxxlist/
 *   GetYbxmxxlist) — '%'/'_'/'[0-9]' khớp mọi dòng, lách ô tìm
 *   chuỗi con (cùng lớp A296 dot-2517 đã escape). py service bỏ
 *   qua nên giữ nguyên.
 * - A296: rà lại validator/schema/label — không defect mới vòng
 *   này (escape dot-2517, enum dot-2488, sort dot-2592 chờ deploy
 *   backend, zt 502 vendor DDL + YiBao residual).
 */
const row = (over: Record<string, unknown>) => ({
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Quan ly he thong',
  enName: null,
  code: null,
  appId: null,
  icon: null,
  urlAddress: null,
  target: null,
  px: 2,
  description: null,
  zt: '1',
  ...over,
});

describe('dot2595 A020 normalizeMenuRows zt/subpage fail-closed', () => {
  it('zt khác 1 (vô hiệu) bị chặn, không hiện như menu thật', () => {
    expect(() => normalizeMenuRows([row({ zt: '0' })] as never)).toThrow(
      ClientsDataConflictError,
    );
    expect(() => normalizeMenuRows([row({ zt: '2' })] as never)).toThrow(
      ClientsDataConflictError,
    );
  });

  it('target subpage (kể cả hoa/đệm trắng) bị chặn; target null/thường giữ', () => {
    expect(() =>
      normalizeMenuRows([row({ target: 'subpage' })] as never),
    ).toThrow(ClientsDataConflictError);
    expect(() =>
      normalizeMenuRows([row({ target: ' SubPage ' })] as never),
    ).toThrow(ClientsDataConflictError);
    expect(normalizeMenuRows([row({ target: null })] as never)).toHaveLength(1);
    expect(
      normalizeMenuRows([row({ target: 'iframe' })] as never),
    ).toHaveLength(1);
  });
});

describe('dot2595 A020 parseMenuPreloadParam', () => {
  it('vắng/0 = không preload, 1 = preload', () => {
    expect(parseMenuPreloadParam(new URLSearchParams())).toBe(false);
    expect(parseMenuPreloadParam(new URLSearchParams('preload=0'))).toBe(false);
    expect(parseMenuPreloadParam(new URLSearchParams('preload=1'))).toBe(true);
  });

  it('giá trị rác/rỗng/trùng lệch = null (route trả 400 tường minh)', () => {
    expect(parseMenuPreloadParam(new URLSearchParams('preload=banana'))).toBeNull();
    expect(parseMenuPreloadParam(new URLSearchParams('preload='))).toBeNull();
    expect(
      parseMenuPreloadParam(new URLSearchParams('preload=1&preload=0')),
    ).toBeNull();
  });

  it('route menu dùng parser + 400, không còn get()==="1" nuốt lặng', () => {
    const route = readFileSync('src/app/api/menu/route.ts', 'utf8');
    expect(route).toContain('parseMenuPreloadParam');
    expect(route).toContain('status: 400');
    expect(route).not.toContain("searchParams.get('preload') === '1'");
  });
});

describe('dot2595 A021 combination LIKE wildcard escape', () => {
  it('keyword danh mục/hệ thống: % _ [ thành literal, chữ thường giữ', () => {
    const catalog: Record<string, unknown> = { type: '101', keyword: '50%_[0-9]' };
    expect(validateCombinationRead('Combination_GetMldzxxList', catalog)).toBeNull();
    expect(catalog.keyword).toBe('50[%][_][[]0-9]');

    const system: Record<string, unknown> = { type: 'qb', keyword: 'Glucose 5%' };
    expect(validateCombinationRead('Combination_GetYpxxList', system)).toBeNull();
    expect(system.keyword).toBe('Glucose 5[%]');
  });

  it('lọc BHYT gjybdm/pzwh/ypmc escape; py (service bỏ qua) giữ nguyên', () => {
    const payload: Record<string, unknown> = {
      dataSource: '1',
      gjybdm: '%',
      pzwh: 'VN_123',
      ypmc: '[A]',
      py: 'a_b',
    };
    expect(validateCombinationRead('Combination_GetYpypxxList', payload)).toBeNull();
    expect(payload.gjybdm).toBe('[%]');
    expect(payload.pzwh).toBe('VN[_]123');
    expect(payload.ypmc).toBe('[[]A]');
    expect(payload.py).toBe('a_b');
  });
});
