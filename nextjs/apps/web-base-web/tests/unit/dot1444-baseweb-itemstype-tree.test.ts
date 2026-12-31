import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  isKnownItemsType,
  itemsTypeDisplayLabel,
  parseItemsTypeTree,
} from '@/lib/items-type-tree';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

/**
 * dot-1444 — cây chọn ItemsType cho 4 config ItemsData (residual
 * dot-1399). Quyết định mặc định THEO GỐC: bắt buộc chọn loại, không
 * "Tất cả" — ItemsData/Index.cshtml grid không có url ban đầu, tìm/
 * thêm/sửa chưa chọn node đều alert; chỉ khi bấm node mới
 * GetGridJson(itemId=node.id). Khối ItemsData ở 3 trang catalog GIỮ:
 * config giống hệt tu-dien nhưng ngữ cảnh/note từng trang khác và
 * dot-1399 cố ý giữ + đổi title trung thực, chưa chứng minh trùng hoàn
 * toàn về chức năng trang nên không bỏ (cả 4 dùng chung cây này).
 * Node mẫu đúng contract ItemsType_GetTreeJson: {id=Id, text=Name,
 * value=Code, parentId}.
 */
const PAGES = [
  'du-lieu-co-ban/ma-loi',
  'du-lieu-co-ban/phuong-thuc-tra-tien-mat',
  'du-lieu-co-ban/tinh-chat-benh-nhan',
  'tu-dien',
] as const;

describe('dot-1444 BaseWeb cây chọn loại từ điển ItemsData', () => {
  it('parse cây: cha trước con, thụt cấp, value=Id thật (không lấy Code làm ItemId)', () => {
    const options = parseItemsTypeTree([
      { id: 'id-con', text: 'Loại con', value: 'ConCode', parentId: 'id-cha' },
      { id: 'id-cha', text: 'Loại cha', value: 'ChaCode', parentId: null },
      { id: 'id-goc2', text: 'Gốc hai', value: 'Goc2', parentId: '' },
      { id: 'id-chau', text: 'Cháu', value: 'ChauCode', parentId: 'id-con' },
    ]);
    expect(options.map((o) => [o.value, o.depth])).toEqual([
      ['id-cha', 0],
      ['id-con', 1],
      ['id-chau', 2],
      ['id-goc2', 0],
    ]);
    expect(options[1].label).toBe('— Loại con (ConCode)');
    expect(isKnownItemsType(options, 'id-con')).toBe(true);
    // Code không phải ItemId: chọn theo Code phải bị coi là lạ
    expect(isKnownItemsType(options, 'ConCode')).toBe(false);
    expect(itemsTypeDisplayLabel(options, 'id-con')).toBe('Loại con (ConCode)');
    expect(itemsTypeDisplayLabel(options, 'guid-la')).toBe('Loại không còn trong cây');
    expect(itemsTypeDisplayLabel(options, '')).toBe('—');
  });

  it('parse cây: mồ côi/chu trình không mất node; trùng id khác nội dung/shape lạ fail-closed (vòng 52 S1)', () => {
    // Vòng 51 S1 nối parseTreeNodeRows fail-closed vào parser:
    // chu trình/mồ côi vẫn do tầng dựng cây coi như gốc (không mất
    // node), nhưng payload lệch spec không còn fail-soft bỏ qua.
    const options = parseItemsTypeTree([
      { id: 'a', text: 'A', value: 'A', parentId: 'b' },
      { id: 'b', text: 'B', value: 'B', parentId: 'a' },
      { id: 'c', text: '', value: 'CCode', parentId: 'khong-ton-tai' },
    ]);
    expect(options.map((o) => o.value).sort()).toEqual(['a', 'b', 'c']);
    expect(options.find((o) => o.value === 'a')?.name).toBe('A');
    expect(options.find((o) => o.value === 'c')?.label).toBe('CCode');
    const err = 'Dữ liệu cây lựa chọn không hợp lệ';
    // Trùng id khác tên/mã/cha: danh tính mơ hồ, không giữ dòng đầu.
    expect(() =>
      parseItemsTypeTree([
        { id: 'a', text: 'A', value: 'A', parentId: 'b' },
        { id: 'a', text: 'A trùng', value: 'A2', parentId: null },
      ]),
    ).toThrow(err);
    for (const badRow of [{ id: '', text: 'Không id', value: 'X', parentId: null }, null, 'rác']) {
      expect(() => parseItemsTypeTree([badRow])).toThrow(err);
    }
    for (const bad of [null, undefined, {}, 'x', 42]) {
      expect(() => parseItemsTypeTree(bad)).toThrow(err);
    }
    // Cây rỗng thật vẫn là [] (không phân biệt bằng lỗi).
    expect(parseItemsTypeTree([])).toEqual([]);
  });

  it('4 config: itemsTypeFilter + ItemId select required, không GUID hardcode, giữ cả 4 khối', () => {
    for (const rel of PAGES) {
      const src = readApp(`src/app/${rel}/page.tsx`);
      expect(src, rel).toContain("listAction: 'ItemsData_GetGridJson'");
      expect(src, rel).toContain('itemsTypeFilter: true');
      expect(src, rel).toContain(
        "{ name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true }",
      );
      expect(src, rel).not.toContain('fixedParams');
      expect(src, rel).not.toContain('nhập ItemId');
      // Không hardcode GUID loại từ điển (giá trị theo DB)
      expect(src, rel).not.toMatch(
        /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/,
      );
    }
    // 3 trang catalog vẫn nêu rõ khối này không phải danh mục của trang
    for (const rel of PAGES.slice(0, 3)) {
      expect(readApp(`src/app/${rel}/page.tsx`), rel).toContain('không phải danh mục');
    }
  });

  it('component: bắt buộc chọn (không Tất cả), lọc itemId, thêm mới từ cây, lỗi tải cây tiếng Việt', () => {
    const client = readApp('src/components/BaseCrudClient.tsx');
    expect(client).toContain("bffGet('ItemsType_GetTreeJson', {})");
    expect(client).toContain('parseItemsTypeTree(data)');
    // Không option "Tất cả" cho cây loại; "Tất cả" duy nhất là mặc định
    // select searchFields dot-1678 (lọc zt/ypflCode), không phải cây loại.
    expect(client.match(/label: 'Tất cả'/g)).toHaveLength(1);
    expect(client).toContain("(f.options ?? [{ value: '', label: 'Tất cả' }])");
    expect(client).not.toContain('>Tất cả<');
    expect(client).toContain('— Chọn loại từ điển —');
    expect(client).toContain('Vui lòng chọn loại từ điển trước.');
    expect(client).toContain('Vui lòng chọn loại từ điển để xem các mục của loại đó.');
    // Chọn loại -> search.itemId -> load gửi param itemId; xóa keyword như gốc
    expect(client).toContain('const nextSearch = { ...search, itemId: id };');
    expect(client).toContain('void load(1, \'\', nextSearch);');
    // Chưa chọn thì không tải list lần đầu
    expect(client).toContain('useState(!config.itemsTypeFilter)');
    // Thêm mới lấy loại đang chọn; submit chặn ItemId trống/lạ
    expect(client).toContain('if (config.itemsTypeFilter) init.ItemId = selectedTypeId;');
    // dot-3417: dot-3351 báo lỗi tại trường qua failField (vẫn setError bên trong).
    expect(client).toContain("failField('ItemId', 'Vui lòng chọn loại từ điển');");
    expect(client).toContain("failField('ItemId', 'Vui lòng chọn loại từ điển trong danh sách');");
    expect(client).toContain('isKnownItemsType(treeOptions, itemId)');
    // Lỗi tải cây: thông báo tiếng Việt + tải lại, không nhập tay
    expect(client).toContain('Không tải được cây loại từ điển. Vui lòng thử tải lại');
    expect(client).toContain('Tải lại cây loại từ điển');
    expect(client).toContain("setTreeState('error')");
    // Cột ItemId hiện tên loại, không GUID thô
    expect(client).toContain('itemsTypeDisplayLabel(treeOptions, row[c.key])');
    // Action đã allowlist từ trước, không mở action mới
    expect(readApp('src/lib/base-actions.ts')).toContain("'ItemsType_GetTreeJson': 'rows'");
  });

  it('gốc/backend: node.id là itemId/ItemId, chưa chọn không tải, GetCommonList lọc ItemId', () => {
    const index = readRepo('nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Index.cshtml');
    expect(index).toContain('url: "/ItemsType/GetTreeJson"');
    expect(index).toContain('postData: { itemId: $("#itemTree").getCurrentNode().id');
    expect(index).toContain('Vui lòng chọn nhóm từ điển lớn bên trái trước.');
    const form = readRepo('nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Form.cshtml');
    expect(form).toContain('postData["ItemId"] = itemId;');
    const ctrl = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    expect(ctrl).toContain('GetCommonList(P(r, "itemId"), Keyword(r))');
    expect(ctrl).toContain('Node(item.Id, item.Name, item.Code, item.ParentId,');
  });
});
