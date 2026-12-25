import { describe, expect, it } from 'vitest';
import {
  buildAuthorizeMenu,
  buildDataItems,
  ClientsDataConflictError,
  normalizeMenuRows,
} from '@/lib/clients-data';

/**
 * dot-2610 review104 slice2 (A020 ClientsData/GetClientsDataJson):
 * residual sau dot-2591/2595/2597 (zt/subpage/preload/__proto__/id).
 * (1) Phạm vi tổ chức: gốc non-admin + BaseAPI GetMenuList đều chỉ
 *     OrganizeId == null (dùng chung) hoặc == org phiên; BFF cũ nhận
 *     mọi organizeId (cơ sở khác/'*'/trắng) nên upstream lệch spec
 *     hiện menu cơ sở khác như menu của mình. Nay normalize nhận org
 *     phiên (route truyền cùng org envelope svc top-prefer) và
 *     fail-closed; '*'/trắng chặn kể cả không truyền org.
 * (2) Audit-identity rò: schema menu passthrough nên field ngoài
 *     SysModuleVO 13 field (creatorCode/lastModifierCode/ChildNodes
 *     tiêm/isOpenToOrg…) đi thẳng ra data + authorizeMenu, trùng id
 *     khác mỗi field ngoài bị dedupe first-wins lặng. Nay chiếu
 *     allowlist 13 field trước dedupe/trả về.
 * (3) Cap: rows/chiều sâu cây/loại-mục từ điển không trần — chuỗi
 *     cha sâu đệ quy buildAuthorizeMenu tràn stack, payload phình
 *     không giới hạn. Trần rộng (menu thật 58 dòng probe dot-2336,
 *     từ điển 72 loại/388 mục probe dot-127) chỉ chặn lệch spec.
 * Residual KHÔNG promote: nguồn menu BaseAPI khác gốc HOSP (admin
 * name-whitelist/org, zt vô hiệu từ điển, Description config),
 * Shell sidebar tĩnh chưa ăn /api/menu (không chạm Shell.tsx).
 */
const row = (over: Record<string, unknown>) => ({
  id: 'm1', organizeId: null, parentId: null, name: 'Menu', enName: null,
  code: null, appId: null, icon: null, urlAddress: null, target: null,
  px: 1, description: null, zt: '1', ...over,
});

describe('dot2610 A020 normalizeMenuRows phạm vi tổ chức fail-closed', () => {
  it('organizeId cơ sở khác/* /trắng ném conflict khi có org phiên', () => {
    for (const organizeId of ['org-2', '*', '', '   ', ' org-1 ']) {
      expect(() =>
        normalizeMenuRows([row({ organizeId })] as never, 'org-1'),
      ).toThrow(ClientsDataConflictError);
    }
  });

  it('organizeId null (dùng chung) và đúng org phiên giữ nguyên', () => {
    const rows = normalizeMenuRows(
      [row({ id: 'a', organizeId: null }), row({ id: 'b', organizeId: 'org-1', px: 2 })] as never,
      'org-1',
    );
    expect(rows.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it("không truyền org vẫn chặn '*'/trắng (không phải dùng chung)", () => {
    for (const organizeId of ['*', '']) {
      expect(() => normalizeMenuRows([row({ organizeId })] as never)).toThrow(
        ClientsDataConflictError,
      );
    }
  });
});

describe('dot2610 A020 chiếu allowlist 13 field, không rò audit/extra', () => {
  it('field ngoài VO bị loại khỏi data phẳng lẫn cây authorizeMenu', () => {
    const rows = normalizeMenuRows([
      row({
        creatorCode: 'admin-x',
        lastModifierCode: 'admin-y',
        createTime: '2026-01-01',
        isOpenToOrg: true,
        ChildNodes: [{ id: 'tiem' }],
      }),
    ] as never, 'org-1');
    expect(Object.keys(rows[0]).sort()).toEqual([
      'appId', 'code', 'description', 'enName', 'icon', 'id', 'name',
      'organizeId', 'parentId', 'px', 'target', 'urlAddress', 'zt',
    ]);
    const { tree } = buildAuthorizeMenu(rows);
    expect(tree[0].ChildNodes).toEqual([]);
    expect(JSON.stringify(tree)).not.toContain('admin-x');
  });

  it('trùng id chỉ khác field ngoài VO dedupe sau chiếu, khác danh tính thật vẫn ném', () => {
    expect(
      normalizeMenuRows(
        [row({ creatorCode: 'a' }), row({ creatorCode: 'b' })] as never,
        'org-1',
      ),
    ).toHaveLength(1);
    expect(() =>
      normalizeMenuRows([row({}), row({ name: 'Khac' })] as never, 'org-1'),
    ).toThrow(ClientsDataConflictError);
  });
});

describe('dot2610 A020 cap rows/chiều sâu/từ điển', () => {
  it('menu quá 5000 dòng thô ném conflict thay vì payload không trần', () => {
    const many = Array.from({ length: 5001 }, (_, i) =>
      row({ id: `m${i}`, px: i }),
    );
    expect(() => normalizeMenuRows(many as never, 'org-1')).toThrow(
      ClientsDataConflictError,
    );
  });

  it('chuỗi cha sâu quá 64 cấp ném conflict thay vì tràn stack đệ quy', () => {
    const chain = Array.from({ length: 70 }, (_, i) =>
      row({ id: `c${i}`, parentId: i === 0 ? null : `c${i - 1}`, px: i }),
    );
    const rows = normalizeMenuRows(chain as never, 'org-1');
    expect(() => buildAuthorizeMenu(rows)).toThrow(ClientsDataConflictError);
  });

  it('cây sâu hợp lệ 4 cấp vẫn dựng đúng', () => {
    const chain = Array.from({ length: 4 }, (_, i) =>
      row({ id: `c${i}`, parentId: i === 0 ? null : `c${i - 1}`, px: i }),
    );
    const { tree, orphanCount } = buildAuthorizeMenu(
      normalizeMenuRows(chain as never, 'org-1'),
    );
    expect(orphanCount).toBe(0);
    expect(tree[0].ChildNodes[0].ChildNodes[0].ChildNodes[0].id).toBe('c3');
  });

  it('từ điển quá trần loại/mục ném conflict', () => {
    const groups = Array.from({ length: 2001 }, (_, i) => ({
      type: `T${i}`,
      items: [],
    }));
    expect(() => buildDataItems(groups)).toThrow(ClientsDataConflictError);
    const big = [{
      type: 'T',
      items: Array.from({ length: 50001 }, (_, i) => ({
        name: `M${i}`, code: `${i}`, zt: '1',
      })),
    }];
    expect(() => buildDataItems(big)).toThrow(ClientsDataConflictError);
  });
});
