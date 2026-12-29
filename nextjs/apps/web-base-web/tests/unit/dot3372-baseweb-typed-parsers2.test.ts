import { describe, expect, it } from 'vitest';
import { parseApplicationOptions, parseAuthOrgNodes } from '@/lib/app-org-auth';
import { checkedCodeOptionsOrNull } from '@/lib/code-selector';
import { extractCatalogRows } from '@/lib/drug-dictionary';
import { normalizeOperator } from '@/lib/sso-adopt';
import { decodeJwtExp } from '@/lib/user-token';

/**
 * dot-3372 (vòng 5 slice 4/6) — typed parser fail-closed còn sót:
 * parser đã có kênh lỗi rõ (null) nhưng còn lỗ bỏ-lặng một phần /
 * bỏ qua metadata lệch spec. Nay payload lệch spec -> null để UI/
 * route hiện lỗi tường minh; []/0/null/false thật giữ nguyên.
 * Không sửa app pages/globals/Shell/docs.
 */

describe('dot-3372 checkedCodeOptionsOrNull không bỏ dòng lặng', () => {
  const spec = { valueFields: ['value'], labelFields: ['text'] };
  const good = { text: 'Uống', value: 'U', checkstate: 1 };

  it('[] thật, checkstate 0 thật, trùng mã cùng tên giữ nguyên', () => {
    expect(checkedCodeOptionsOrNull([], spec)).toEqual([]);
    expect(
      checkedCodeOptionsOrNull([{ text: 'Tiêm', value: 'T', checkstate: 0 }], spec),
    ).toEqual([{ value: 'T', label: 'Tiêm (T)', name: 'Tiêm', checked: false }]);
    expect(
      checkedCodeOptionsOrNull([good, { ...good, checkstate: 0 }], spec),
    ).toHaveLength(1);
  });

  it('trộn dòng thật + rác/thiếu/trùng mơ hồ -> null, không ready thiếu', () => {
    for (const bad of [
      [good, null],
      [good, 'x'],
      [good, ['T']],
      [good, { text: '', value: 'T', checkstate: 0 }],
      [good, { text: 'Tiêm', value: '', checkstate: 0 }],
      [good, { text: 'Tên khác', value: 'U', checkstate: 0 }],
    ]) {
      expect(checkedCodeOptionsOrNull(bad, spec)).toBeNull();
    }
  });

  it('checkstate có mặt mà hỏng -> null, không thành chưa chọn giả', () => {
    for (const checkstate of ['0x1', '1.0', 1.5, -1, null, [1], {}, NaN, Infinity]) {
      expect(
        checkedCodeOptionsOrNull([{ ...good, checkstate }], spec),
      ).toBeNull();
    }
    // Chuỗi nguyên/bool hợp lệ cũ giữ nguyên semantics.
    expect(
      checkedCodeOptionsOrNull([{ ...good, checkstate: '2' }], spec)?.[0].checked,
    ).toBe(true);
    expect(
      checkedCodeOptionsOrNull([{ text: 'Uống', value: 'U', checked: false }], spec)?.[0]
        .checked,
    ).toBe(false);
  });
});

describe('dot-3372 normalizeOperator sai kiểu không nuốt lặng', () => {
  it('null/thiếu thật, [] thật, false thật giữ nguyên', () => {
    const op = normalizeOperator({
      UserId: 'u1',
      UserCode: null,
      RoleIdList: [],
      RoleCodeList: null,
      IsRoot: false,
      IsAdministrator: null,
    });
    expect(op?.userId).toBe('u1');
    expect(op?.userCode).toBeNull();
    expect(op?.roleIdList).toEqual([]);
    expect(op?.isRoot).toBe(false);
  });

  it('field sai kiểu / danh sách trộn rác / raw mảng -> null', () => {
    for (const bad of [
      [],
      { UserId: 123, UserCode: '000000' },
      { UserId: 'u1', RoleIdList: ['r1', 2] },
      { UserId: 'u1', RoleIdList: 'r1' },
      { UserId: 'u1', yfbmCodeList: [null] },
      { UserId: 'u1', IsRoot: 'true' },
      { UserId: 'u1', IsAdministrator: 1 },
      { UserId: 'u1', TopOrganizeId: { id: 'org' } },
    ]) {
      expect(normalizeOperator(bad)).toBeNull();
    }
  });
});

describe('dot-3372 extractCatalogRows metadata lệch spec', () => {
  it('[] thật, total 0 thật, shape cũ không metadata giữ nguyên', () => {
    expect(extractCatalogRows({ ok: true, data: [], total: 0 })).toEqual([]);
    expect(extractCatalogRows({ data: [{ a: 1 }] })).toEqual([{ a: 1 }]);
    expect(
      extractCatalogRows({
        ok: true,
        data: { rows: [], total: 0, page: 1, records: 0 },
      }),
    ).toEqual([]);
    expect(
      extractCatalogRows({
        ok: true,
        data: { rows: [{ a: 1 }], total: 43, page: 1, records: 43 },
      }),
    ).toEqual([{ a: 1 }]);
  });

  it('total/count/page lệch, total 1e21, total != records -> null', () => {
    for (const bad of [
      { ok: true, data: [{ a: 1 }], total: 2 },
      { ok: true, data: [{ a: 1 }], total: 1e21 },
      { ok: true, data: [{ a: 1 }], count: 0 },
      { ok: true, data: { rows: [{ a: 1 }], total: 1e21, records: 1e21 } },
      { ok: true, data: { rows: [{ a: 1 }], total: 5, records: 3 } },
      { ok: true, data: { rows: [{ a: 1 }], total: 1, page: 0, records: 1 } },
      { ok: true, data: { rows: [{ a: 1 }], total: 1, page: 1.5, records: 1 } },
      { ok: true, count: 2, data: { rows: [{ a: 1 }], total: 1, records: 1 } },
    ]) {
      expect(extractCatalogRows(bad)).toBeNull();
    }
  });
});

describe('dot-3372 app-org-auth metadata/Node lệch spec', () => {
  it('[] thật + total/records 0, checkstate 0 thật giữ nguyên', () => {
    expect(
      parseApplicationOptions({ rows: [], total: 0, page: 1, records: 0 }, 0),
    ).toEqual([]);
    expect(
      parseAuthOrgNodes(
        [{ id: 'o1', text: 'A', value: null, parentId: null, checkstate: 0, showcheck: true }],
        1,
      ),
    ).toEqual([{ id: 'o1', name: 'A', code: null, checked: false }]);
  });

  it('wrapper paged metadata hỏng -> null', () => {
    const rows = [{ Id: 'a', Name: 'A' }];
    for (const bad of [
      { rows, total: '1', page: 1, records: 1 },
      { rows, total: 1, page: 0, records: 1 },
      { rows, total: 1, page: 1.5, records: 1 },
      { rows, total: 1, page: 1, records: 0 },
      { rows, total: 0, page: 1, records: 1 },
      { rows, total: 1e21, page: 1, records: 1 },
    ]) {
      expect(parseApplicationOptions(bad, 1)).toBeNull();
    }
  });

  it('parentId/showcheck lệch spec Node -> null', () => {
    const node = { id: 'o1', text: 'A', value: 'A1', checkstate: 1 };
    expect(parseAuthOrgNodes([{ ...node, parentId: 'cha' }], 1)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, parentId: 0 }], 1)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, showcheck: false }], 1)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, showcheck: 'true' }], 1)).toBeNull();
  });
});

describe('dot-3372 decodeJwtExp không cache vô hạn', () => {
  const jwt = (payload: unknown) =>
    `${Buffer.from('{}').toString('base64url')}.${Buffer.from(
      JSON.stringify(payload),
    ).toString('base64url')}.sig`;

  it('exp nguyên dương thật giữ nguyên', () => {
    expect(decodeJwtExp(jwt({ exp: 1790000000 }))).toBe(1790000000);
  });

  it('exp 0/âm/lẻ/chuỗi/thiếu, payload không phải object -> null', () => {
    for (const bad of [
      { exp: 0 },
      { exp: -1 },
      { exp: 1790000000.5 },
      { exp: '1790000000' },
      { exp: null },
      {},
      [],
      5,
      null,
    ]) {
      expect(decodeJwtExp(jwt(bad))).toBeNull();
    }
    // JSON không chứa Infinity được; payload text exp=1e999 -> Infinity.
    const inf = `${Buffer.from('{}').toString('base64url')}.${Buffer.from(
      '{"exp":1e999}',
    ).toString('base64url')}.sig`;
    expect(decodeJwtExp(inf)).toBeNull();
  });
});
