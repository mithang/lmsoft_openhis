import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';

/**
 * Vòng 46 S4 — họ vai trò đang giữ (Role_GetRoleList) phía client.
 * Spec máy chủ RoleListTreeNodesSchema (base-api.ts, vòng 42 S1):
 * Node(Id, Name, Code, null, checkstate=Count) — id khóa chính
 * không trắng/khác '*'/khác chữ Infinity/NaN, không trùng;
 * text/value chuỗi hoặc null; parentId=null, isexpand/complete/
 * showcheck=true, hasChildren=false, img/Ex1/Code/Ex3=null;
 * checkstate int32 không âm. Trước vòng này client chỉ kiểm dòng
 * đang giữ: checkstate rác bị nuốt thành "không giữ" (danh sách
 * thiếu/"chưa gán vai trò" giả), dòng không giữ trùng id/sai kiểu
 * và field Node cố định lệch vẫn qua. Nay lệch spec -> null để
 * giao diện báo lỗi rõ; [] thật, checkstate 0/'0', value/text
 * null ở dòng không giữ và checkstate chuỗi nguyên legacy
 * (dot-2092) giữ nguyên.
 */
describe('vòng 46 S4 parseHeldRoles fail-closed toàn dòng', () => {
  it('giữ nguyên [] thật, 0/null thật và chuỗi nguyên legacy', () => {
    expect(parseHeldRoles([], 0)).toEqual([]);
    expect(
      parseHeldRoles(
        [
          { id: 'r1', text: 'Quản trị', value: 'ADMIN', checkstate: 1 },
          { id: 'r2', text: null, value: null, checkstate: 0 },
          { id: 'r3', text: 'Điều dưỡng', value: null, checkstate: ' 02 ' },
          { id: 'r4', text: 'Bác sĩ', value: 'BS', checkstate: '00' },
          {
            id: 'r5',
            text: 'Kế toán',
            value: null,
            parentId: null,
            isexpand: true,
            complete: true,
            showcheck: true,
            hasChildren: false,
            img: null,
            Ex1: null,
            Code: null,
            Ex3: null,
            checkstate: 2147483647,
          },
        ],
        5,
      ),
    ).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r3', name: 'Điều dưỡng', code: null },
      { id: 'r5', name: 'Kế toán', code: null },
    ]);
    // Dạng bọc {rows} cũ + metadata khớp vẫn qua.
    expect(
      parseHeldRoles(
        { rows: [{ id: 'r1', text: 'A', value: null, checkstate: 1 }], total: 1, records: 1, page: 1 },
        1,
      ),
    ).toHaveLength(1);
  });

  it('checkstate rác/thiếu/vượt trần int32 -> null, không nuốt thành không giữ', () => {
    for (const bad of [
      true,
      [1],
      {},
      null,
      undefined,
      0.5,
      -1,
      Infinity,
      NaN,
      2147483648,
      '0x1',
      '1e0',
      '+1',
      '1.0',
      '',
      '  ',
      '2147483648',
      '99999999999999999999',
    ]) {
      expect(
        parseHeldRoles([{ id: 'r1', text: 'A', value: null, checkstate: bad }], 1),
      ).toBeNull();
    }
    expect(parseHeldRoles([{ id: 'r1', text: 'A', value: null }], 1)).toBeNull();
    // Một dòng rác lẫn dòng thật cũng hỏng cả payload, không thiếu giả.
    expect(
      parseHeldRoles(
        [
          { id: 'r1', text: 'A', value: null, checkstate: 1 },
          { id: 'r2', text: 'B', value: null, checkstate: 'x' },
        ],
        2,
      ),
    ).toBeNull();
  });

  it('dòng không giữ cũng phải đúng spec: id/trùng/text/value', () => {
    // Trùng id giữa dòng giữ và dòng không giữ (kể cả khác khoảng trắng bao).
    expect(
      parseHeldRoles(
        [
          { id: 'r1', text: 'A', value: null, checkstate: 1 },
          { id: ' r1 ', text: 'B', value: null, checkstate: 0 },
        ],
        2,
      ),
    ).toBeNull();
    for (const badRow of [
      { id: '*', text: 'A', value: null, checkstate: 0 },
      { id: 'Infinity', text: 'A', value: null, checkstate: 0 },
      { id: '-NaN', text: 'A', value: null, checkstate: 1 },
      { id: '  ', text: 'A', value: null, checkstate: 0 },
      { id: 7, text: 'A', value: null, checkstate: 0 },
      { text: 'A', value: null, checkstate: 0 },
      { id: 'r1', text: {}, value: null, checkstate: 0 },
      { id: 'r1', text: 7, value: null, checkstate: 0 },
      { id: 'r1', text: 'A', value: {}, checkstate: 0 },
      { id: 'r1', text: 'A', value: 7, checkstate: 0 },
    ]) {
      expect(parseHeldRoles([badRow], 1)).toBeNull();
    }
  });

  it('field Node cố định có mặt mà lệch spec -> null; vắng mặt (shape cũ) giữ', () => {
    const base = { id: 'r1', text: 'A', value: null, checkstate: 1 };
    for (const bad of [
      { parentId: 'r0' },
      { isexpand: false },
      { complete: false },
      { showcheck: false },
      { hasChildren: true },
      { img: 'x.png' },
      { Ex1: 'x' },
      { Code: 'ADMIN' },
      { Ex3: 'x' },
    ]) {
      expect(parseHeldRoles([{ ...base, ...bad }], 1)).toBeNull();
    }
    expect(parseHeldRoles([base], 1)).toHaveLength(1);
  });

  it('metadata wrapper lệch, mảng thưa, field thừa kế prototype -> null', () => {
    const row = { id: 'r1', text: 'A', value: null, checkstate: 1 };
    expect(parseHeldRoles({ rows: [row], total: 2 }, 1)).toBeNull();
    expect(parseHeldRoles({ rows: [row], records: 0 }, 1)).toBeNull();
    expect(parseHeldRoles({ rows: [row], page: 2 }, 1)).toBeNull();
    expect(parseHeldRoles({ rows: [], total: 0, records: 0, page: 1 }, 0)).toEqual([]);
    const sparse: unknown[] = [];
    sparse.length = 1;
    expect(parseHeldRoles(sparse, 1)).toBeNull();
    // id/checkstate chỉ có trên prototype không phải payload thật.
    const inherited = Object.create({ id: 'r1', checkstate: 1 }) as Record<string, unknown>;
    inherited.text = 'A';
    inherited.value = null;
    expect(parseHeldRoles([inherited], 1)).toBeNull();
  });
});
