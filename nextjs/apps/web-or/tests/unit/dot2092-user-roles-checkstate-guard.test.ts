import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';

// dot-2092: checkstate backend là int (RoleTreeNode.checkstate /
// Count) + selected bool. Number() trần nhận true/[1]/"0x1"/"1e0"/
// "+1"/"1.0"/0.5/Infinity thành vai trò đang giữ giả (chỉ hiển thị).
describe('dot-2092 parseHeldRoles checkstate guard', () => {
  it('chỉ int dương/chuỗi nguyên thập phân/selected=true là đang giữ', () => {
    const rows = [
      { id: 'a', text: 'A', checkstate: 1 },
      { id: 'b', text: 'B', checkstate: 2 },
      { id: 'c', text: 'C', checkstate: '1' },
      { id: 'd', text: 'D', checkstate: ' 2 ' },
      { id: 'e', text: 'E', checkstate: '01' },
      { id: 'f', text: 'F', checkstate: 0, selected: true },
      { id: 'g', text: 'G', checkstate: 0 },
      { id: 'h', text: 'H', checkstate: '0' },
      { id: 'i', text: 'I', checkstate: '00' },
      { id: 'j', text: 'J', checkstate: true },
      { id: 'k', text: 'K', checkstate: [1] },
      { id: 'l', text: 'L', checkstate: '0x1' },
      { id: 'm', text: 'M', checkstate: '1e0' },
      { id: 'n', text: 'N', checkstate: '+1' },
      { id: 'o', text: 'O', checkstate: '1.0' },
      { id: 'p', text: 'P', checkstate: 0.5 },
      { id: 'q', text: 'Q', checkstate: Infinity },
      { id: 'r', text: 'R', checkstate: -1 },
      { id: 's', text: 'S', selected: 'true' },
      { id: 't', text: 'T' },
    ];
    // dot-2158: parseHeldRoles trả HeldRole[] | null (fail-closed).
    expect(parseHeldRoles(rows)?.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
});
