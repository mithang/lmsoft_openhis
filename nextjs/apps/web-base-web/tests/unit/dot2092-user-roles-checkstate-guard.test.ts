import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';

// dot-2092: checkstate backend là int (RoleTreeNode.checkstate /
// Count). Number() trần nhận true/[1]/"0x1"/"1e0"/
// "+1"/"1.0"/0.5/Infinity thành vai trò đang giữ giả (chỉ hiển thị).
// Vòng 46 S4: checkstate rác không còn bị nuốt thành "không giữ"
// (danh sách thiếu giả) mà hỏng cả payload -> null; ca hợp lệ giữ
// nguyên kỳ vọng cũ.
describe('dot-2092 parseHeldRoles checkstate guard', () => {
  it('chỉ int dương/chuỗi nguyên thập phân là đang giữ', () => {
    const rows = [
      { id: 'a', text: 'A', checkstate: 1 },
      { id: 'b', text: 'B', checkstate: 2 },
      { id: 'c', text: 'C', checkstate: '1' },
      { id: 'd', text: 'D', checkstate: ' 2 ' },
      { id: 'e', text: 'E', checkstate: '01' },
      { id: 'g', text: 'G', checkstate: 0 },
      { id: 'h', text: 'H', checkstate: '0' },
      { id: 'i', text: 'I', checkstate: '00' },
    ];
    // dot-2159: parseHeldRoles(data, count) trả HeldRole[] | null (fail-closed).
    expect(parseHeldRoles(rows, rows.length)?.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('checkstate rác/thiếu -> null thay vì bỏ lặng (vòng 46 S4)', () => {
    for (const bad of [true, [1], '0x1', '1e0', '+1', '1.0', 0.5, Infinity, -1, undefined]) {
      expect(parseHeldRoles([{ id: 'x', text: 'X', checkstate: bad }], 1)).toBeNull();
    }
    expect(parseHeldRoles([{ id: 't', text: 'T' }], 1)).toBeNull();
  });
});
