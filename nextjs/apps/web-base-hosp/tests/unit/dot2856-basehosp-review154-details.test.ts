import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2856 (review154 slice1) — audit lai A404/A436/A442 Details
 * (dot-2852 da merge) doi chieu view goc, sua gap con lai truoc
 * live-check promote:
 * - A404 ModuleButton/Details: hint chi-doc hua nut "Sua" ca khi
 *   non-root khong co nut Sua trong panel (gate IsRoot dung goc)
 *   -> hint theo isRoot; nhan zt du "Tuy chon: Hieu luc" nhu goc.
 * - A436 Role/Details: goc wizard luon co ca #btn_last (disabled
 *   o buoc 1) va #btn_next (disabled o buoc 2), chuyen buoc khong
 *   cho formSerialize; Next cu chi hien 1 nut va khoa Buoc tiep
 *   theo khi form loi/dang tai nen cay quyen (nap doc lap) khong
 *   toi duoc neu GetFormJson loi. Cay quyen chi-doc con hien huong
 *   dan "Tich menu cha..." du checkbox disabled.
 * - A442 Staff/Details (BaseCrudClient dung chung): GetFormJson
 *   loi/data null/Id lech thi panel van mo tu dong luoi (thieu
 *   OrganizeId, audit co the lech) chi kem banner loi -> Details
 *   fail-closed nhu A404/A436 (validate Id khop dong), Form sua
 *   giu fallback cu. Audit o Details hien raw ISO/sentinel trong
 *   khi luoi + A404/A436 dung auditCellDisplay fail-closed.
 *   Nhan zt du "Tuy chon — Hieu luc" nhu Staff/Details goc.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const moduleClient = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
const roleClient = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
const permissionTree = read('src/app/to-chuc/vai-tro/PermissionTree.tsx');
const staffPage = read('src/app/to-chuc/nhan-vien/page.tsx');
const crud = read('src/components/BaseCrudClient.tsx');

describe('dot-2856 A404 hint Sua theo gate IsRoot + nhan Tuy chon', () => {
  it('non-root khong bi hua nut Sua khong ton tai', () => {
    // dot-2864: fake sửa được test2 (dot-2858) nên hint xét
    // cùng điều kiện nút Sửa; non-root thường vẫn chỉ-đọc.
    expect(moduleClient).toContain(
      "isRoot || (isFakeRoot && details.id === FAKE_ROOT_BUTTON_ID)\n              ? 'Chế độ chỉ-đọc — bấm “Sửa” để mở biểu mẫu sửa riêng của nút này.'\n              : 'Chế độ chỉ-đọc.'",
    );
    expect(moduleClient).toContain('Tùy chọn:');
  });
});

describe('dot-2856 A436 wizard Details dung nut goc + cay doc lap', () => {
  it('ca Buoc truoc/Buoc tiep theo luon hien, disabled dung dau/cuoi', () => {
    expect(roleClient).toContain('id="role-details-prev-btn"');
    expect(roleClient).toContain('disabled={details.step === 1}');
    expect(roleClient).toContain('id="role-details-next-btn"');
    expect(roleClient).toContain('disabled={details.step === 2}');
    // Khong khoa chuyen buoc vi form dang tai/loi (cay nap doc lap).
    expect(roleClient).not.toContain(
      'disabled={details.loading || !!details.error}',
    );
  });

  it('buoc 2 render truoc nhanh loi form, loi chi o buoc 1', () => {
    const panel = roleClient.slice(roleClient.indexOf('role-details-panel'));
    const step2 = panel.indexOf('details.step === 2 ? (');
    const formError = panel.indexOf('details.error ? (');
    expect(step2).toBeGreaterThan(-1);
    expect(formError).toBeGreaterThan(step2);
  });

  it('cay quyen chi-doc khong hien huong dan tich', () => {
    expect(roleClient).toContain('readOnly');
    expect(permissionTree).toContain('readOnly = false');
    expect(permissionTree).toContain(
      'Cây quyền chỉ-đọc — các quyền đã gán cho vai trò này.',
    );
    expect(permissionTree).toContain("readOnly ? 'cursor-default'");
  });

  it('nhan zt du Tuy chon nhu Role/Details goc', () => {
    const panel = roleClient.slice(roleClient.indexOf('role-details-panel'));
    expect(panel).toContain('Tùy chọn:');
  });
});

describe('dot-2856 A442 Details fail-closed + audit fail-closed', () => {
  it('detailsPreloadSource chi nhan record Id khop dong', async () => {
    const lib = (await import('../../src/components/BaseCrudClient')) as {
      detailsPreloadSource?: (
        data: unknown,
        idField: string,
        id: string,
      ) => Record<string, unknown> | null;
    };
    expect(typeof lib.detailsPreloadSource).toBe('function');
    const fn = lib.detailsPreloadSource as NonNullable<
      typeof lib.detailsPreloadSource
    >;
    expect(fn({ Id: 's1', Name: 'A' }, 'Id', 's1')).toEqual({
      Id: 's1',
      Name: 'A',
    });
    expect(fn({ Id: 's2' }, 'Id', 's1')).toBeNull();
    expect(fn(null, 'Id', 's1')).toBeNull();
    expect(fn([], 'Id', 's1')).toBeNull();
    expect(fn({}, 'Id', 's1')).toBeNull();
    expect(fn({ Id: ' s1 ' }, 'Id', 's1')).toEqual({ Id: ' s1 ' });
  });

  it('openEdit details dung helper + loi thi khong mo panel, edit giu cu', () => {
    expect(crud).toContain('detailsPreloadSource(data, idField, id)');
    expect(crud).toContain(
      "mode === 'details' && config.formAction",
    );
    expect(crud).toContain('Không tải được chi tiết bản ghi');
  });

  it('audit Details qua auditCellDisplay, khong raw ISO', () => {
    expect(crud).toContain(
      "formMode === 'details'\n                      ? (auditCellDisplay(f.name, form[f.name]) ?? form[f.name] ?? '')",
    );
  });

  it('nhan zt Staff Details du Tuy chon nhu goc', () => {
    expect(staffPage).toContain("zt: 'Tùy chọn — Hiệu lực'");
  });
});
