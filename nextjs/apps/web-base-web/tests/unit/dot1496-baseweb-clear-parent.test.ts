// dot-1496: chon rong xoa cap cha chua xoa that (residual dot-1485).
// Chuoi chung minh offline:
// - Client cu bo field rong khoi entity; backend Ent overlay (BaseController.cs)
//   giu gia tri cu khi field vang mat, chi null tuong minh moi xoa.
// - BFF sanitize cu bo moi null ke ca trong entity -> null tu client cung
//   bi nuot, nen phai giu hep dung entity.ParentId: null.
// - Department/ItemsType/Organize ParentId string, ChargeCategory int?.
//   '' khong dung thay null: Department con cho kiem ParentId == null
//   (cay khoa UserStaff), ChargeCategory int? khong co chung minh bind ''.
//   ItemsType SubmitForm chuan hoa null/''/'0' -> null. Organize bat buoc
//   ParentId (backend Fail khi rong) nen khong xoa cha o 2 khoi co-so.
// - Chi sua khi sua ban ghi co cha that va chon rong; tao moi/cha cu rong
//   payload giu nguyen. Khong GUID tho, khong noi test khoa cu.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { isParentCleared } from '@/lib/parent-tree';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const GUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

describe('dot-1496 isParentCleared (chi xoa cha that khi sua, field tuy chon)', () => {
  it('sua + cha cu co that + chon rong -> xoa (Department/ChargeCategory/ItemsType)', () => {
    expect(isParentCleared('ban-ghi-1', undefined, 'cha-cu', '')).toBe(true);
    expect(isParentCleared('12', undefined, '3', '  ')).toBe(true);
    expect(isParentCleared('ban-ghi-1', false, 'cha-ngoai-cay', '')).toBe(true);
  });

  it('tao moi khong doi payload create hop le', () => {
    expect(isParentCleared('', undefined, 'cha-cu', '')).toBe(false);
    expect(isParentCleared('', undefined, '', '')).toBe(false);
  });

  it('Organize required khong bao gio xoa cha', () => {
    expect(isParentCleared('ban-ghi-1', true, 'cha-cu', '')).toBe(false);
  });

  it('cha cu da rong/goc 0 hoac van chon cha -> khong phai xoa', () => {
    expect(isParentCleared('ban-ghi-1', undefined, '', '')).toBe(false);
    expect(isParentCleared('ban-ghi-1', undefined, '0', '')).toBe(false);
    expect(isParentCleared('ban-ghi-1', undefined, null, '')).toBe(false);
    expect(isParentCleared('ban-ghi-1', undefined, 'cha-cu', 'cha-moi')).toBe(false);
    expect(isParentCleared('ban-ghi-1', undefined, 'cha-cu', 'cha-cu')).toBe(false);
  });
});

describe('dot-1496 sanitize giu hep entity.ParentId: null', () => {
  it('giu null xoa cha trong entity, van bo identity va null khac', () => {
    const out = sanitizeBasePayload({
      keyValue: 'ban-ghi-1',
      ParentId: null,
      entity: {
        Name: 'Khoa con',
        ParentId: null,
        Description: null,
        OrganizeId: 'org-khac',
        CreatorCode: 'hacker',
      },
      items: [{ ParentId: null, px: 1 }],
      logOnEntity: { ParentId: null },
    });
    expect(out).toEqual({
      keyValue: 'ban-ghi-1',
      entity: { Name: 'Khoa con', ParentId: null },
      items: [{ px: 1 }],
      logOnEntity: {},
    });
  });

  it('entity long sau khong duoc giu null; gia tri cha that giu nguyen', () => {
    const out = sanitizeBasePayload({
      entity: { ParentId: 'cha-that', nested: { ParentId: null }, entity: { ParentId: null } },
    });
    expect(out).toEqual({
      entity: { ParentId: 'cha-that', nested: {}, entity: {} },
    });
    expect(sanitizeBasePayload({ entity: { ParentId: '12' } })).toEqual({
      entity: { ParentId: '12' },
    });
  });
});

describe('dot-1496 chung cu backend + day noi client', () => {
  it('Ent overlay: vang mat giu cu, null tuong minh xoa; kieu ParentId 4 khoi', () => {
    const base = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs',
    );
    expect(base).toContain('field vắng mặt giữ giá trị');
    expect(base).toContain('field null tường minh thì xóa');
    const ent = (rel: string) =>
      readRepo(`Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/${rel}`);
    expect(ent('SystemManage/SysDepartmentEntity.cs')).toContain('public string ParentId');
    expect(ent('SystemManage/SysItemsEntity.cs')).toContain('public string ParentId');
    expect(ent('SystemManage/SysOrganizeEntity.cs')).toContain('public string ParentId');
    expect(ent('Settlement/SysChargeCategoryEntity.cs')).toContain('public int? ParentId');
    expect(ent('Settlement/SysChargeCategoryBaseEntity.cs')).toContain('public int? ParentId');
  });

  it('semantics goc: Organize bat buoc, ItemsType chuan hoa null, Department kiem == null', () => {
    const sys = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
    );
    expect(sys).toContain('throw Fail("Vui lòng chọn cơ sở cấp trên")');
    expect(sys).toContain('if (isEdit && keyValue == entity.ParentId)');
    const sys2 = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    expect(sys2).toContain(
      'entity.ParentId = (string.IsNullOrWhiteSpace(entity.ParentId) || entity.ParentId == "0")',
    );
    const sett = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    expect(sett).toContain('keyValue.Value == entity.ParentId');
    expect(sett).toContain('item.ParentId.HasValue && item.ParentId.Value != 0');
    const staff = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.UserStaff.cs',
    );
    expect(staff).toContain('deptItem.ParentId == null ? orgItem.Id : deptItem.ParentId');
  });

  it('config: 3 khoi tuy chon xoa duoc cha, 2 khoi co-so required', () => {
    for (const rel of [
      'src/app/du-lieu-co-ban/khoa/page.tsx',
      'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
      'src/app/du-lieu-co-ban/sys-items/page.tsx',
    ]) {
      expect(readApp(rel), rel).toContain("name: 'ParentId'");
      expect(readApp(rel), rel).toContain('parentTree:');
      expect(readApp(rel), rel).not.toMatch(/ParentId'[^}]*required: true/);
    }
    for (const rel of ['src/app/co-so/page.tsx', 'src/app/co-so/chi-tiet/page.tsx']) {
      expect(readApp(rel), rel).toMatch(/ParentId'[^}]*required: true[^}]*parentTree/);
    }
  });

  it('client gui null tuong minh dung dieu kien, khong GUID tho', () => {
    const client = readApp('src/components/BaseCrudClient.tsx');
    expect(client).toContain('isParentCleared(editingId, parentField.required,');
    expect(client).toContain('entity[parentField.name] = null;');
    expect(client).not.toMatch(GUID_RE);
    expect(readApp('src/lib/parent-tree.ts')).not.toMatch(GUID_RE);
    expect(readApp('src/lib/base-actions.ts')).not.toMatch(GUID_RE);
  });
});
