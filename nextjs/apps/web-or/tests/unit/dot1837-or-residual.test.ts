import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { groupMenuByWorkspace, type MenuNode } from '@/lib/menu';

/**
 * dot-1837 OR residual (stacked dot-1833 4697fd9a4, base V2.2
 * 544f734ca; dot-1833 chưa có verify-report khi mở vòng, không
 * fix-forward bắt buộc được ghi nhận).
 * FE tĩnh, không backend: cây menu RealMenu chỉ hiển thị 2 cấp
 * (gốc + con trực tiếp của gốc) nhưng groupMenuByWorkspace chỉ
 * tách mồ côi khi cha thiếu hẳn — node cấp 3+, con của node mồ
 * côi, node tự làm cha và chu trình cha-con không thuộc gốc/con
 * của gốc/mồ côi nên biến mất khỏi sidebar dù total vẫn đếm.
 * Mồ côi nay = có cha nhưng cha không phải gốc (cha thiếu giữ
 * nguyên), nhãn RealMenu nói đúng cả hai trường hợp. Không chạm
 * users.ts/or-api.ts/baseapi.ts (union merge-tree + svcOrganizeId
 * fallback chờ quyết), Shell/HO71/allowlist/backend, Lưu mẫu
 * phí/BedCode, không probe GetNewFieldUniqueValueDB; payload
 * ghi/key/endpoint nguyên, hủy-only/multi-cancel nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const node = (p: Partial<MenuNode> & { id: string; name: string }): MenuNode =>
  ({ parentId: null, zt: '1', ...p }) as MenuNode;

describe('dot-1837 OR residual', () => {
  it('menu cấp 3+/con mồ côi/tự-cha/chu trình vào orphans, không biến mất', () => {
    const nodes = [
      node({ id: 'ROOT-1', name: 'Quan ly phau thuat' }),
      node({ id: 'child-1', name: 'Con', parentId: ' root-1 ' }),
      node({ id: 'grand-1', name: 'Cháu cấp 3', parentId: 'child-1' }),
      node({ id: 'orphan-1', name: 'Mồ côi cha thiếu', parentId: 'khong-co' }),
      node({ id: 'orphan-child', name: 'Con của mồ côi', parentId: 'orphan-1' }),
      node({ id: 'self-1', name: 'Tự làm cha', parentId: ' SELF-1 ' }),
      node({ id: 'cycle-a', name: 'Chu trình A', parentId: 'cycle-b' }),
      node({ id: 'cycle-b', name: 'Chu trình B', parentId: 'cycle-a' }),
    ];
    const { groups, orphans } = groupMenuByWorkspace(nodes);
    expect(groups).toHaveLength(1);
    expect(groups[0].roots.map((r) => r.node.name)).toEqual(['Quan ly phau thuat']);
    // Con trực tiếp của gốc (trim/hoa-thường dot-1768/1797) nguyên.
    expect(groups[0].roots[0].children.map((c) => c.name)).toEqual(['Con']);
    // Thứ tự orphans giữ thứ tự dữ liệu vào, gồm cha thiếu như cũ.
    expect(orphans.map((o) => o.name)).toEqual([
      'Cháu cấp 3',
      'Mồ côi cha thiếu',
      'Con của mồ côi',
      'Tự làm cha',
      'Chu trình A',
      'Chu trình B',
    ]);
    // Mọi node hiện đúng 1 chỗ: gốc + con của gốc + orphans = tổng.
    const shown =
      groups.reduce(
        (n, g) => n + g.roots.reduce((m, r) => m + 1 + r.children.length, 0),
        0,
      ) + orphans.length;
    expect(shown).toBe(nodes.length);
  });

  it('menu 2 cấp chuẩn không đổi; nhãn orphans nói đúng cha thiếu/không phải gốc', () => {
    const { groups, orphans } = groupMenuByWorkspace([
      node({ id: 'root-1', name: 'Quan ly phau thuat', parentId: '   ' }),
      node({ id: 'child-1', name: 'Con', parentId: 'root-1' }),
    ]);
    expect(groups[0].roots[0].children.map((c) => c.name)).toEqual(['Con']);
    expect(orphans).toEqual([]);
    expect(groupMenuByWorkspace([])).toEqual({ groups: [], orphans: [] });

    const src = read('src/components/RealMenu.tsx');
    expect(src).toContain(
      'Mục chưa xếp nhóm — nhóm cha thiếu hoặc không phải nhóm gốc trong dữ liệu trả về',
    );
    expect(src).not.toContain('thiếu nhóm cha trong dữ liệu trả về');
    const menuSrc = read('src/lib/menu.ts');
    expect(menuSrc).toContain('!rootIds.has(parentOf(n))');
    expect(menuSrc).not.toContain('!byId.has(parentOf(n))');
  });
});
