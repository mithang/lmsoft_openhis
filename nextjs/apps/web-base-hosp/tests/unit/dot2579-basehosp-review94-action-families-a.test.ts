import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validatePharmacyDepartmentSubmit } from '../../src/lib/pharmacy-department';
import {
  validateRehabChargeClassificationList,
  validateRehabChargeClassificationRead,
  validateRehabChargeClassificationSubmit,
} from '../../src/lib/rehab-charge-classification';
import { validateSysTCMSyndromeRead } from '../../src/lib/sys-tcm-syndrome-read';
import { validateSysTCMSyndromeSubmit } from '../../src/lib/sys-tcm-syndrome-submit';

/**
 * dot-2579 review94 slice1 (A408/A409 PharmacyDepartment Index/Form,
 * A490/A491 SysTCMSyndrome Index/Form, A428 RehabChargeClassification
 * Index): 5 action có view gốc thật (Views/PharmacyDepartment,
 * Views/SysTCMSyndrome + Areas/Settlement, Views/
 * RehabChargeClassification) — không thuộc 56 route chết (chỉ
 * Details A410/A492/A429 thuộc nhóm đó, không đụng ở dot này).
 *
 * Planning/Review (senior tự approve): nghiên cứu app tương tự —
 * Bahmni/OpenMRS admin danh mục (placeholder là gợi ý nhập phân biệt
 * nhãn, cột lưới theo thứ tự nghiệp vụ mã→tên, form theo thứ tự nhập
 * tên→mã) + jqGrid/DataTables server-side (keyword/page/rows là tham
 * số thật, alias lệch/pagination lồng không được bỏ lặng). Quyết:
 * placeholder nguyên văn .cshtml (kể cả rỗng/không thuộc tính ->
 * placeholder: '' thay vì trùng nhãn mặc định BaseCrudClient), lưới
 * Rehab đúng Index gốc Mã/Tên/py/Hiệu lực/audit/Thứ tự cuối trong
 * khi form giữ Tên/Mã/py/px/zt (field cột-only/form-only tiền lệ
 * dot-2495/2500/2502/2503), validator đọc Rehab fail-closed như
 * Pharmacy dot-2503/TCM dot-2502, TCM pagination lồng chặn tường
 * minh vì Page() backend đọc thật, alias trùng khác hoa/thường lệch
 * giá trị ở Rehab submit chặn như TCM dot-2502. Không sửa
 * BaseCrudClient/Shell/base-bff dùng chung, không thêm flow ghi mới.
 * Residual: Tổ chức select gốc thay org phiên (sanitize/ForceIdentity),
 * nhãn checkbox ynwbz/fybz/zt gộp nhãn trường (BaseCrudClient dùng
 * chung), Xóa Rehab là superset ngoài Index gốc nhưng là action
 * DeleteForm A168 đã PASS, TCM 0 dòng nên Sửa live chưa chứng minh,
 * Rehab org-session (DDL tổ chức gốc thay phiên), auto-py/auto-mã
 * (toShouPin/GetNewFieldUniqueValue) không có ở Next — py/mã nhập tay
 * required như form gốc validate.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const VIEWS = [
  'Views/PharmacyDepartment/Index.cshtml',
  'Views/PharmacyDepartment/Form.cshtml',
  'Views/SysTCMSyndrome/Index.cshtml',
  'Views/SysTCMSyndrome/Form.cshtml',
  'Areas/Settlement/Views/SysTCMSyndrome/Index.cshtml',
  'Areas/Settlement/Views/SysTCMSyndrome/Form.cshtml',
  'Views/RehabChargeClassification/Index.cshtml',
];

function gridCols(cshtml: string): string[] {
  return [...cshtml.matchAll(/label: ['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

interface PageField {
  name: string;
  label: string;
  rest: string;
}
function pageFields(page: string): PageField[] {
  return [
    ...page.matchAll(/\{ name: '([^']+)', label: '([^']+)'([^}]*)\}/g),
  ].map((m) => ({ name: m[1], label: m[2], rest: m[3] }));
}
const tableLabels = (page: string) =>
  pageFields(page)
    .filter((f) => !f.rest.includes('hideInTable'))
    .map((f) => f.label);
const formLabels = (page: string) =>
  pageFields(page)
    .filter((f) => !f.rest.includes('hideInForm'))
    .map((f) => f.label);

const pharmacyPage = src('src/app/du-lieu-co-ban/khoa-duoc/page.tsx');
const tcmPage = src('src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx');
const rehabPage = src('src/app/phuc-hoi/phan-loai-phi/page.tsx');

describe('dot2579 review94 A408/A409/A490/A491/A428 gốc tồn tại', () => {
  it('7 view gốc (kể cả Settlement TCM) tồn tại, keyword chung nguyên văn', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    for (const v of [
      'Views/PharmacyDepartment/Index.cshtml',
      'Views/SysTCMSyndrome/Index.cshtml',
      'Views/RehabChargeClassification/Index.cshtml',
    ]) {
      expect(view(v)).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
      expect(view(v)).toContain('Tạo mới');
      expect(view(v)).toContain('Sửa');
    }
    for (const page of [pharmacyPage, tcmPage, rehabPage]) {
      expect(page).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    }
  });
});

describe('dot2579 A408/A409 PharmacyDepartment', () => {
  it('lưới đúng Index gốc (bỏ Khóa chính ẩn), form đúng Form gốc', () => {
    expect(gridCols(view('Views/PharmacyDepartment/Index.cshtml'))).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Mã đầu chữ', 'Mã khoa', 'Hiệu lực',
      'Người tạo', 'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối',
      'Thứ tự',
    ]);
    expect(tableLabels(pharmacyPage)).toEqual([
      'Tên', 'Mã', 'Mã đầu chữ', 'Mã khoa', 'Hiệu lực', 'Người tạo',
      'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối', 'Thứ tự',
    ]);
    expect(formLabels(pharmacyPage)).toEqual([
      'Tên', 'Mã', 'Mã khoa tương ứng', 'Cờ trong/ngoài viện',
      'Cấp khoa dược', 'Cờ phát thuốc', 'Cờ ngoại trú/nội trú',
      'Mã đầu chữ', 'Thứ tự', 'Hiệu lực',
    ]);
  });

  it('placeholder form nguyên văn gốc (py/px rỗng)', () => {
    const form = view('Views/PharmacyDepartment/Form.cshtml');
    expect(form).toContain('placeholder="Vui lòng nhập tên"');
    expect(form).toContain('placeholder="Vui lòng nhập mã"');
    expect(form).toContain('placeholder="Vui lòng nhập mã khoa"');
    expect(pharmacyPage).toContain(
      "{ name: 'yfbmmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(pharmacyPage).toContain(
      "{ name: 'yfbmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }",
    );
    expect(pharmacyPage).toContain("placeholder: 'Vui lòng nhập mã khoa'");
    expect(pharmacyPage).toContain(
      "{ name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }",
    );
    expect(pharmacyPage).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }",
    );
  });

  it('submit validator: required/enum/cắt audit giữ nguyên (lock)', () => {
    const payload: Record<string, unknown> = {
      entity: {
        yfbmmc: ' Khoa dược ', yfbmCode: 'KD01', ksCode: 'KS01',
        yjbmjb: '1', mzzybz: '3', py: 'KD', px: '2', zt: '1',
        CreatorCode: 'gia', CreateTime: '2099-01-01',
        LastModifierCode: 'gia', LastModifyTime: '2099-01-01',
      },
    };
    expect(validatePharmacyDepartmentSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    expect(entity.CreatorCode).toBeUndefined();
    expect(entity.CreateTime).toBeUndefined();
    expect(
      validatePharmacyDepartmentSubmit({ entity: { yfbmmc: 'x' } }),
    ).not.toBeNull();
  });
});

describe('dot2579 A490/A491 SysTCMSyndrome', () => {
  it('lưới đúng Index gốc, form đúng Form gốc', () => {
    expect(gridCols(view('Views/SysTCMSyndrome/Index.cshtml'))).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Mã đầu chữ', 'Mã Wubi', 'Cho phép sửa',
      'Hiệu lực', 'Người tạo', 'Thời gian tạo', 'Sửa cuối',
      'Thời gian sửa cuối', 'Thứ tự',
    ]);
    expect(tableLabels(tcmPage)).toEqual([
      'Tên', 'Mã', 'Mã đầu chữ', 'Mã Wubi', 'Cho phép sửa', 'Hiệu lực',
      'Người tạo', 'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối',
      'Thứ tự',
    ]);
    expect(formLabels(tcmPage)).toEqual([
      'Tên', 'Mã', 'Mã đầu chữ', 'Mã Wubi', 'Thứ tự', 'Hiệu lực',
    ]);
    expect(tcmPage).toContain('editGateAllowEdit: true');
  });

  it('placeholder form nguyên văn gốc (py/wb/px rỗng)', () => {
    expect(tcmPage).toContain("placeholder: 'Vui lòng nhập tên'");
    expect(tcmPage).toContain("placeholder: 'Vui lòng nhập mã'");
    expect(tcmPage).toContain(
      "{ name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: ''}",
    );
    expect(tcmPage).toContain(
      "{ name: 'wb', label: 'Mã Wubi', placeholder: '' }",
    );
    expect(tcmPage).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }",
    );
  });

  it('đọc: pagination lồng chặn (Page backend đọc thật), lưới rỗng hợp lệ', () => {
    expect(
      validateSysTCMSyndromeRead('SysTCMSyndrome_GetGridJson', {
        pagination: { page: 2, rows: 20 },
      }),
    ).not.toBeNull();
    const empty: Record<string, unknown> = { page: '1', rows: '20' };
    expect(
      validateSysTCMSyndromeRead('SysTCMSyndrome_GetGridJson', empty),
    ).toBeNull();
    expect(empty).toEqual({ page: 1, rows: 20 });
  });

  it('submit validator: required/cắt audit+OrganizeId giữ nguyên (lock)', () => {
    const payload: Record<string, unknown> = {
      entity: {
        zhmc: 'Chứng hậu', zhCode: 'CH01', py: 'CH', zt: '1',
        OrganizeId: 'gia', CreatorCode: 'gia', CreateTime: '2099-01-01',
      },
    };
    expect(validateSysTCMSyndromeSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    expect(entity.OrganizeId).toBeUndefined();
    expect(entity.CreatorCode).toBeUndefined();
    expect(validateSysTCMSyndromeSubmit({ entity: {} })).not.toBeNull();
  });
});

describe('dot2579 A428 RehabChargeClassification Index', () => {
  it('lưới Mã/Tên/py/Hiệu lực/audit/Thứ tự cuối, form Tên/Mã/py/px/zt', () => {
    expect(
      gridCols(view('Views/RehabChargeClassification/Index.cshtml')),
    ).toEqual([
      'sfflId', 'Mã', 'Tên', 'Mã đầu chữ', 'Hiệu lực', 'Thời gian tạo',
      'Thời gian sửa cuối', 'Thứ tự',
    ]);
    expect(tableLabels(rehabPage)).toEqual([
      'Mã', 'Tên', 'Mã đầu chữ', 'Hiệu lực', 'Thời gian tạo',
      'Thời gian sửa cuối', 'Thứ tự',
    ]);
    expect(formLabels(rehabPage)).toEqual([
      'Tên', 'Mã', 'Mã đầu chữ', 'Thứ tự', 'Hiệu lực',
    ]);
  });

  it('form gốc không thuộc tính placeholder -> placeholder rỗng, không trùng nhãn', () => {
    const form = view('Views/RehabChargeClassification/Form.cshtml');
    expect(form).not.toContain('placeholder=');
    for (const frag of [
      "{ name: 'Name', label: 'Tên', required: true, placeholder: '' }",
      "{ name: 'Code', label: 'Mã', required: true, hideInTable: true, placeholder: '' }",
      "{ name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: ''}",
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }",
    ]) {
      expect(rehabPage).toContain(frag);
    }
  });

  it('list validator fail-closed: alias lệch/dài/page-rows/pagination, strip lạ', () => {
    expect(
      validateRehabChargeClassificationList({ keyword: 'a', key: 'b' }),
    ).not.toBeNull();
    expect(
      validateRehabChargeClassificationList({ keyword: 'x'.repeat(201) }),
    ).not.toBeNull();
    expect(
      validateRehabChargeClassificationList({ page: 'abc' }),
    ).not.toBeNull();
    expect(
      validateRehabChargeClassificationList({ rows: 501 }),
    ).not.toBeNull();
    expect(
      validateRehabChargeClassificationList({
        pagination: { page: 2 },
      }),
    ).not.toBeNull();
    const ok: Record<string, unknown> = {
      keyword: ' PL ', page: '2', rows: '20', zt: '1', orgScope: '*',
    };
    expect(validateRehabChargeClassificationList(ok)).toBeNull();
    expect(ok).toEqual({
      keyword: 'PL', page: 2, rows: 20, orgScope: '*',
    });
    expect(validateRehabChargeClassificationList({})).toBeNull();
  });

  it('read validator: chỉ giữ khóa gốc, bỏ field lạ, thiếu khóa chặn', () => {
    const ok: Record<string, unknown> = {
      keyValue: ' abc-1 ', zt: '1', orgScope: '*',
    };
    expect(validateRehabChargeClassificationRead(ok)).toBeNull();
    expect(ok).toEqual({
      sfflId: 'abc-1', keyValue: 'abc-1', orgScope: '*',
    });
    expect(validateRehabChargeClassificationRead({})).not.toBeNull();
    expect(
      validateRehabChargeClassificationRead({
        sfflId: 'a', keyValue: 'b',
      }),
    ).not.toBeNull();
  });

  it('submit: alias trùng khác case lệch giá trị chặn, audit cắt (lock)', () => {
    expect(
      validateRehabChargeClassificationSubmit({
        entity: { Name: 'A', name: 'B', Code: 'C1', py: 'A' },
      }),
    ).not.toBeNull();
    expect(
      validateRehabChargeClassificationSubmit({
        entity: { Name: 'A', Code: 'C1', py: 'A', px: '1', PX: '2' },
      }),
    ).not.toBeNull();
    expect(
      validateRehabChargeClassificationSubmit({
        entity: { Name: 'A', Code: 'C1', py: 'A', zt: '1', ZT: '0' },
      }),
    ).not.toBeNull();
    const payload: Record<string, unknown> = {
      entity: {
        Name: 'A', Code: 'C1', py: 'A',
        CreateTime: '2099-01-01', LastModifyTime: '2099-01-01',
      },
    };
    expect(validateRehabChargeClassificationSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    expect(entity.CreateTime).toBeUndefined();
    expect(entity.LastModifyTime).toBeUndefined();
  });
});

describe('dot2579 nối dispatch BFF (lock, không sửa base-bff)', () => {
  it('validator 3 họ đã nối trong base-bff', () => {
    const bff = src('src/lib/base-bff.ts');
    for (const frag of [
      'validatePharmacyDepartmentRead(action, payload)',
      'validatePharmacyDepartmentSubmit(payload)',
      'validateSysTCMSyndromeRead(action, payload)',
      'validateSysTCMSyndromeSubmit(payload)',
      'validateRehabChargeClassificationList(payload)',
      'validateRehabChargeClassificationRead(payload)',
      'validateRehabChargeClassificationSubmit(payload)',
    ]) {
      expect(bff).toContain(frag);
    }
  });
});
