import { describe, expect, it } from 'vitest';
import { buildDynamicMenu, displayMenuLabel } from '@/lib/dynamic-menu';

/**
 * dot-mau3-s1 (web-base-hosp mẫu 3): đóng residual dot-label-s4 —
 * alias "Quản lý chung" còn thiếu nên tên DB không dấu
 * "Quan ly chung" hiện nguyên văn trên menu. Chỉ tầng hiển thị:
 * không đổi id/href/key.
 */
describe('dot-mau3-s1 dynamic-menu: nhãn Quản lý chung', () => {
  it('đầu vào không dấu -> tiếng Việt có dấu đầy đủ', () => {
    expect(displayMenuLabel('Quan ly chung')).toBe('Quản lý chung');
    expect(displayMenuLabel('QUAN LY CHUNG')).toBe('Quản lý chung');
    // Dấu một phần vẫn chuẩn hóa đủ dấu qua từ điển.
    expect(displayMenuLabel('Quản ly chung')).toBe('Quản lý chung');
    expect(displayMenuLabel('Quản lý chung')).toBe('Quản lý chung');
  });

  it('nhóm trong cây menu được gắn nhãn mới, id/href giữ nguyên', () => {
    const state = buildDynamicMenu([
      {
        id: 'g-quan-ly-chung',
        parentId: null,
        name: 'Quan ly chung',
        urlAddress: null,
        ChildNodes: [
          {
            id: 'leaf-loai-san-pham',
            parentId: 'g-quan-ly-chung',
            name: 'Loai san pham',
            urlAddress: '/san-pham/loai-san-pham',
            ChildNodes: [],
          },
        ],
      },
    ]);
    expect(state.kind).toBe('authorized');
    const [group] = state.items;
    expect([group.id, group.label, group.href]).toEqual([
      'g-quan-ly-chung',
      'Quản lý chung',
      null,
    ]);
    expect(group.children[0].id).toBe('leaf-loai-san-pham');
    expect(group.children[0].href).toBe('/san-pham/loai-san-pham');
  });
});
