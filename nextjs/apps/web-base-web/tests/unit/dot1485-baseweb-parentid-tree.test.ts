// dot-1485: ParentId 5 khoi cay con lai (co-so x2, khoa, nhom-thu-phi,
// sys-items) tu nhap tay '(ma)' -> select cay dung goc. Bang chung goc:
// - Organize (HOSP.Web non-Areas Views/Organize/Form): ParentId select
//   required bindSelect /Organize/GetChildTreeSelectJson; API
//   Organize_SubmitForm bat buoc ParentId + chan tu chon chinh minh.
//   (Ban Areas/Base Web an ParentId nhung API dung cho Next theo ban
//   non-Areas — comment dau BaseController.Sys.cs.)
// - Department/Form: ParentId select tuy chon, bindSelect theo OrganizeId
//   /Department/GetTreeSelectJson?treeidFieldName=Id&organizeId=...; API
//   Department_GetTreeSelectJson scope Org(session) (list cung Org),
//   treeidFieldName=Id -> Node(Id,Name,Id,ParentId), mac dinh Code la sai
//   dinh dang ParentId nen phai truyen Id.
// - ChargeCategory/Form: ParentId select tuy chon,
//   /ChargeCategory/GetTreeSelectJson?treeidFieldName=dlId&organizeId=...;
//   API ScopeOrg(session) (list cung scope), Node(dlId,dlmc,dlId,ParentId),
//   ParentId int? (0/rong = goc), payload giu chuoi dlId nhu nhap tay cu.
// - ItemsType/Form (Base Web): ParentId select tuy chon bindSelect
//   /ItemsType/GetTreeSelectJson; API Node(Id,Name,Id,ParentId),
//   SubmitForm chuan hoa ''/'0' -> null.
// Ca 4 action da trong BASE_READ_ACTIONS. Khong hardcode GUID, khong hien
// GUID tho o cot/select; cha cu ngoai cay giu khi sua (mirror dot-1444),
// doi sang gia tri la bi chan, tu chon chinh minh/con chau bi loai+chan.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  excludeSelfAndDescendants,
  isKnownParent,
  parentDisplayLabel,
  parseParentTree,
} from '@/lib/parent-tree';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const GUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

describe('dot-1485 parseParentTree (node phang TreeSelect goc)', () => {
  it('cha truoc con, thut cap, value = id payload (GUID hoac dlId chuoi)', () => {
    const opts = parseParentTree([
      { id: 'con', text: 'Khoa con', value: 'con', parentId: 'cha' },
      { id: 'cha', text: 'Khoa cha', value: 'cha', parentId: null },
      { id: 'chau', text: 'Khoa chau', value: 'chau', parentId: 'con' },
      { id: '12', text: 'Nhom phi', value: '12', parentId: null },
    ]);
    expect(opts.map((o) => [o.value, o.label, o.parentId])).toEqual([
      ['cha', 'Khoa cha', ''],
      ['con', '— Khoa con', 'cha'],
      ['chau', '— — Khoa chau', 'con'],
      ['12', 'Nhom phi', ''],
    ]);
  });

  it('mo coi/chu trinh khong mat node; trung id khac noi dung/shape la fail-closed (vong 52 S1)', () => {
    // Vong 51 S1 noi parseTreeNodeRows fail-closed: chu trinh/mo coi
    // van coi nhu goc o tang dung cay, payload lech spec nem loi ro
    // thay vi fail-soft bo qua/ggiu dong dau.
    const opts = parseParentTree([
      { id: 'a', text: 'A', value: 'a', parentId: 'b' },
      { id: 'b', text: 'B', value: 'b', parentId: 'a' },
      { id: 'c', text: 'C mo coi', value: 'c', parentId: 'khong-ton-tai' },
    ]);
    expect(opts.map((o) => o.value).sort()).toEqual(['a', 'b', 'c']);
    const err = 'Dữ liệu cây lựa chọn không hợp lệ';
    expect(() =>
      parseParentTree([
        { id: 'a', text: 'A', value: 'a', parentId: 'b' },
        { id: 'a', text: 'A trung', value: 'a', parentId: null },
      ]),
    ).toThrow(err);
    for (const badRow of [{ text: 'thieu id' }, null, 'rac']) {
      expect(() => parseParentTree([badRow])).toThrow(err);
    }
    for (const bad of [null, { rows: [] }, 'x']) {
      expect(() => parseParentTree(bad)).toThrow(err);
    }
    expect(parseParentTree([])).toEqual([]);
  });

  it('ten rong khong lo GUID tho lam nhan', () => {
    const guid = '11111111-2222-3333-4444-555555555555';
    const opts = parseParentTree([{ id: guid, text: '', value: guid, parentId: null }]);
    expect(opts[0].label).toBe('Chưa đặt tên');
    expect(opts[0].label).not.toMatch(GUID_RE);
  });

  it('loai chinh minh + con chau khoi lua chon cha khi sua', () => {
    const opts = parseParentTree([
      { id: 'goc', text: 'Goc', value: 'goc', parentId: null },
      { id: 'minh', text: 'Minh', value: 'minh', parentId: 'goc' },
      { id: 'con', text: 'Con', value: 'con', parentId: 'minh' },
      { id: 'khac', text: 'Khac', value: 'khac', parentId: null },
    ]);
    expect(excludeSelfAndDescendants(opts, 'minh').map((o) => o.value)).toEqual(['goc', 'khac']);
    expect(excludeSelfAndDescendants(opts, '').map((o) => o.value)).toEqual([
      'goc', 'minh', 'con', 'khac',
    ]);
  });

  it('hien cot cha: ten that, la khong GUID, rong/0 -> —', () => {
    const opts = parseParentTree([{ id: 'p1', text: 'Cha mot', value: 'p1', parentId: null }]);
    expect(parentDisplayLabel(opts, 'p1')).toBe('Cha mot');
    expect(parentDisplayLabel(opts, '11111111-2222-3333-4444-555555555555')).toBe(
      'Cấp cha không còn trong cây',
    );
    expect(parentDisplayLabel(opts, '')).toBe('—');
    expect(parentDisplayLabel(opts, '0')).toBe('—');
    expect(parentDisplayLabel(opts, 0)).toBe('—');
    expect(parentDisplayLabel(opts, null)).toBe('—');
    expect(isKnownParent(opts, 'p1')).toBe(true);
    expect(isKnownParent(opts, '')).toBe(false);
    expect(isKnownParent(opts, 'la')).toBe(false);
  });
});

describe('dot-1485 config 5 khoi + bang chung goc/API/allowlist', () => {
  const cases: [string, string][] = [
    ['src/app/co-so/page.tsx',
      "{ name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, parentTree: { action: 'Organize_GetChildTreeSelectJson' } }"],
    ['src/app/co-so/chi-tiet/page.tsx',
      "{ name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, parentTree: { action: 'Organize_GetChildTreeSelectJson' } }"],
    ['src/app/du-lieu-co-ban/khoa/page.tsx',
      "{ name: 'ParentId', label: 'Khoa cha', type: 'select', parentTree: { action: 'Department_GetTreeSelectJson', params: { treeidFieldName: 'Id' } } }"],
    ['src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
      "{ name: 'ParentId', label: 'Phân loại cha', type: 'select', parentTree: { action: 'ChargeCategory_GetTreeSelectJson', params: { treeidFieldName: 'dlId' } } }"],
    ['src/app/du-lieu-co-ban/sys-items/page.tsx',
      "{ name: 'ParentId', label: 'Loại cha', type: 'select', parentTree: { action: 'ItemsType_GetTreeSelectJson' } }"],
  ];

  it('5 config: select cay dung action/param goc, bo (ma), khong GUID hardcode', () => {
    for (const [rel, field] of cases) {
      const src = readApp(rel);
      expect(src, rel).toContain(field);
      expect(src, rel).not.toMatch(/ParentId', label: '[^']+ \(mã\)'/);
      expect(src, rel).not.toMatch(GUID_RE);
    }
  });

  it('goc .NET: 4 form bindSelect dung endpoint, Organize required', () => {
    const org = readRepo('nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Organize/Form.cshtml');
    expect(org).toContain('<select id="ParentId" name="ParentId" class="form-control required">');
    expect(org).toContain('url: "/Organize/GetChildTreeSelectJson"');
    const dept = readRepo('nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Department/Form.cshtml');
    expect(dept).toContain('url: "/Department/GetTreeSelectJson?treeidFieldName=Id&organizeId=" + organizeId');
    const charge = readRepo('nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/ChargeCategory/Form.cshtml');
    expect(charge).toContain('url: "/ChargeCategory/GetTreeSelectJson?treeidFieldName=dlId&organizeId=" + organizeId');
    const items = readRepo('nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsType/Form.cshtml');
    expect(items).toContain('url: "/ItemsType/GetTreeSelectJson"');
  });

  it('API node/payload + allowlist BFF da co ca 4 action', () => {
    const sys = readRepo('Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs');
    expect(sys).toContain('Node(item.Id, item.Name, item.Id,');
    expect(sys).toContain('throw Fail("Vui lòng chọn cơ sở cấp trên")');
    expect(sys).toContain(': Node(item.Id, item.Name, item.Id, item.ParentId)');
    const sys2 = readRepo('Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs');
    expect(sys2).toContain('return data.Select(item => Node(item.Id, item.Name, item.Id, item.ParentId)).ToList();');
    const sett = readRepo('Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs');
    expect(sett).toContain('Node(item.dlId.ToString(), item.dlmc, item.dlId.ToString(),');
    const actions = readApp('src/lib/base-actions.ts');
    for (const a of [
      'Organize_GetChildTreeSelectJson',
      'Department_GetTreeSelectJson',
      'ChargeCategory_GetTreeSelectJson',
      'ItemsType_GetTreeSelectJson',
    ]) {
      expect(actions, a).toContain(`'${a}': 'rows'`);
    }
  });

  it('BaseCrudClient day noi: tai cay, loi tai cay tieng Viet, chan la/tu chon, cot ten cha', () => {
    const client = readApp('src/components/BaseCrudClient.tsx');
    expect(client).toContain('parentTree?: { action: string; params?: Record<string, string> }');
    expect(client).toContain('bffGet(field.parentTree.action, field.parentTree.params ?? {})');
    expect(client).toContain('parseParentTree(data)');
    expect(client).toContain('excludeSelfAndDescendants(parentOptions, editingId)');
    expect(client).toContain('parentDisplayLabel(parentOptions, row[c.key])');
    expect(client).toContain('Cấp cha hiện tại của bản ghi (không còn trong cây)');
    expect(client).toContain('Không tải được cây cấp cha');
    expect(client).toContain('Tải lại cây cấp cha');
    expect(client).toContain('Vui lòng chọn ${f.label} trong danh sách');
    expect(client).toContain('không thể chọn chính bản ghi hoặc cấp dưới làm cấp cha');
    // Payload giu nguyen: ParentId van qua vong entity chung (chuoi nhu cu),
    // khong hardcode GUID trong component/lib.
    expect(client).not.toMatch(GUID_RE);
    expect(readApp('src/lib/parent-tree.ts')).not.toMatch(GUID_RE);
  });

  it('4 khoi ItemsData dot-1450 khong bi dung lai', () => {
    for (const rel of [
      'src/app/du-lieu-co-ban/ma-loi/page.tsx',
      'src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx',
      'src/app/du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx',
      'src/app/tu-dien/page.tsx',
    ]) {
      expect(readApp(rel), rel).not.toContain('ParentId');
      expect(readApp(rel), rel).toContain('itemsTypeFilter: true');
    }
  });
});
