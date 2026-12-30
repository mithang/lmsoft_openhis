import { describe, expect, it } from 'vitest';
import { buildDynamicMenu, displayMenuLabel } from '@/lib/dynamic-menu';

/**
 * dot-label-s4 (vòng sửa nhãn web-base-hosp, mẫu 3 full màn hình
 * giữ nguyên): bổ sung đúng 3 nhãn nhóm dynamic-menu còn thiếu
 * trong từ điển alias của displayMenuLabel.
 *
 * Đối chiếu 8 nhóm nav (Tổ chức, Dữ liệu cơ bản, Thanh toán,
 * Sản phẩm, Phục hồi, Hệ thống, Từ điển, Chung) và biến thể
 * "Quản lý …" của từng nhóm với alias/nhãn-theo-href hiện có:
 * - Nhóm trần: 7/8 đã có, chỉ thiếu "Chung".
 * - "Quản lý …": tổ chức (nhãn /to-chuc), dữ liệu cơ bản, thanh
 *   toán, hệ thống (alias), từ điển (nhãn /tu-dien) đã có; còn
 *   thiếu quản lý sản phẩm, quản lý phục hồi, quản lý chung.
 * Slice này thêm đúng 3 nhãn ưu tiên đầu theo thứ tự giao việc:
 * "Chung", "Quản lý sản phẩm", "Quản lý phục hồi". "Quản lý
 * chung" vẫn còn thiếu — residual cho vòng sau, không tự thêm
 * vượt phạm vi đúng-3-nhãn. Chỉ tầng hiển thị: không đổi
 * id/href/key, không sửa Shell/globals.
 */
describe('dot-label-s4 dynamic-menu: 3 nhãn nhóm bổ sung', () => {
  it('Chung: bản không dấu đầu vào chuẩn hóa hoa/thường về "Chung"', () => {
    // "Chung" vốn không mang dấu thanh; alias ghim dạng chuẩn để
    // Sys_Module.Name nhập "CHUNG"/"chung" vẫn hiện đúng một dạng.
    expect(displayMenuLabel('Chung')).toBe('Chung');
    expect(displayMenuLabel('CHUNG')).toBe('Chung');
    expect(displayMenuLabel('  chung  ')).toBe('Chung');
  });

  it('Quản lý sản phẩm: đầu vào không dấu -> tiếng Việt có dấu', () => {
    expect(displayMenuLabel('Quan ly san pham')).toBe('Quản lý sản phẩm');
    expect(displayMenuLabel('QUAN LY SAN PHAM')).toBe('Quản lý sản phẩm');
    // Dấu một phần vẫn chuẩn hóa đủ dấu qua từ điển.
    expect(displayMenuLabel('Quản ly san pham')).toBe('Quản lý sản phẩm');
    expect(displayMenuLabel('Quản lý sản phẩm')).toBe('Quản lý sản phẩm');
  });

  it('Quản lý phục hồi: đầu vào không dấu -> tiếng Việt có dấu', () => {
    expect(displayMenuLabel('Quan ly phuc hoi')).toBe('Quản lý phục hồi');
    expect(displayMenuLabel('QUAN   LY   PHUC HOI')).toBe('Quản lý phục hồi');
    expect(displayMenuLabel('Quản ly phuc hoi')).toBe('Quản lý phục hồi');
    expect(displayMenuLabel('Quản lý phục hồi')).toBe('Quản lý phục hồi');
  });

  it('nhóm trong cây menu được gắn nhãn mới, id/href giữ nguyên', () => {
    const state = buildDynamicMenu([
      {
        id: 'g-chung',
        parentId: null,
        name: 'CHUNG',
        urlAddress: null,
        ChildNodes: [
          {
            id: 'g-san-pham',
            parentId: 'g-chung',
            name: 'Quan ly san pham',
            urlAddress: null,
            ChildNodes: [
              {
                id: 'leaf-loai-san-pham',
                parentId: 'g-san-pham',
                name: 'Loai san pham',
                urlAddress: '/san-pham/loai-san-pham',
                ChildNodes: [],
              },
            ],
          },
          {
            id: 'g-phuc-hoi',
            parentId: 'g-chung',
            name: 'Quan ly phuc hoi',
            urlAddress: null,
            ChildNodes: [
              {
                id: 'leaf-hang-muc-phuc-hoi',
                parentId: 'g-phuc-hoi',
                name: 'Hang muc phi phuc hoi',
                urlAddress: '/phuc-hoi/hang-muc-phi',
                ChildNodes: [],
              },
            ],
          },
        ],
      },
    ]);
    expect(state.kind).toBe('authorized');
    const [chung] = state.items;
    expect([chung.id, chung.label, chung.href]).toEqual([
      'g-chung',
      'Chung',
      null,
    ]);
    expect(
      chung.children.map((i) => [i.id, i.label, i.href]),
    ).toEqual([
      ['g-san-pham', 'Quản lý sản phẩm', null],
      ['g-phuc-hoi', 'Quản lý phục hồi', null],
    ]);
    expect(chung.children[0].children[0].href).toBe(
      '/san-pham/loai-san-pham',
    );
    expect(chung.children[1].children[0].href).toBe('/phuc-hoi/hang-muc-phi');
  });

  it('7 nhóm trần + biến thể Quản lý đã có từ trước không hồi quy', () => {
    const known: ReadonlyArray<readonly [string, string]> = [
      ['To chuc', 'Tổ chức'],
      ['Du lieu co ban', 'Dữ liệu cơ bản'],
      ['Thanh toan', 'Thanh toán'],
      ['San pham', 'Sản phẩm'],
      ['Phuc hoi', 'Phục hồi'],
      ['He thong', 'Hệ thống'],
      ['Tu dien', 'Từ điển'],
      ['Quan ly to chuc', 'Quản lý tổ chức'],
      ['Quan ly du lieu co ban', 'Quản lý dữ liệu cơ bản'],
      ['Quan ly thanh toan', 'Quản lý thanh toán'],
      ['Quan ly he thong', 'Quản lý hệ thống'],
      ['Quan ly tu dien', 'Quản lý từ điển'],
    ];
    for (const [raw, label] of known) {
      expect(displayMenuLabel(raw), raw).toBe(label);
    }
  });
});
