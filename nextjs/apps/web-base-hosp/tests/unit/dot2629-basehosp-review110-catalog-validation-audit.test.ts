import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CATALOG_STRICT_ACTIONS,
  validateCatalogSubmitStrict,
} from '@/lib/catalog-submit-strict';
import { fetchStaffPicture, pictureFromData } from '@/app/to-chuc/nhan-vien/staff-picture';

/**
 * dot-2629 review110 slice3: (a) X-22/X-23 strict bulk 18
 * SubmitForm họ danh mục (mẫu số con dot-2626: strict
 * 36/100 -> 54/100, SubmitForm 9/48 -> 27/48, còn 46 action)
 * — allowlist field form, cắt audit/identity/top-level/entity
 * lạ, alias lệch fail-closed, entity-id chỉ kèm sửa khớp khóa,
 * sửa chỉ audit/field lạ chặn; validator tầng một từng họ vẫn
 * chạy phía sau trong dispatch. (b) A211 Staff/GetFormPicture:
 * preview chữ ký chỉ-đọc ngay trong form sửa nhân viên như
 * Views/Staff/Form.cshtml gốc (orgId = data.OrganizeId của
 * GetFormJson), tạo mới 0 dòng không gọi action, upload
 * dzqmUpload blocked trung thực không input giả; panel quan hệ
 * giữ nguyên caller cũ.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const AUDIT = {
  CreatorCode: 'hacker',
  CreateTime: '2020-01-01',
  LastModifierCode: 'hacker',
  LastModifyTime: '2020-01-01',
  OrganizeId: 'org-khac',
  TopOrganizeId: 'top',
  userId: 'u1',
  staffId: 's1',
  isRoot: true,
};

/** Payload tạo mới hợp lệ tối thiểu từng action (field form thật). */
const CREATE: Record<string, Record<string, unknown>> = {
  SysMedicineUsage_SubmitForm: { yfCode: 'U1', yfmc: 'Uống', py: 'U', yplx: '1', zt: '1' },
  SysMedicineFormulation_SubmitForm: { jxmc: 'Viên', jxCode: 'J1', py: 'V', px: '2', zt: '1' },
  SysMedicineUnit_SubmitForm: { ypdwmc: 'Viên', ypdwCode: 'D1', px: 1, zt: '1' },
  SysMedicineClassification_SubmitForm: { ypflmc: 'Kháng sinh', ypflCode: 'P1', py: 'K', bz: 'ghi', zt: '1' },
  SysMedicineStorageIOMode_SubmitForm: { crkfsmc: 'Nhập', crkfsCode: 'C1', crkbz: '1', zt: '1' },
  SysNation_SubmitForm: { mzCode: '01', mzmc: 'Kinh', py: 'K', zt: '1' },
  SysNationality_SubmitForm: { gjCode: 'VN', gjmc: 'Việt Nam', py: 'V', zt: '1' },
  SysTCMSyndrome_SubmitForm: { zhmc: 'Chứng', zhCode: 'Z1', py: 'C', wb: '', zt: '1' },
  SysDiagnosis_SubmitForm: { zdmc: 'Cảm', zdCode: 'J00', py: 'C', zt: '1', mxb: '0' },
  SysDiagnosis_SurSubmitForm: { ssm: 'S1', ssjb: '1', sslx: '0', pym: 'S', zt: '1' },
  SysWardRoom_SubmitForm: { bqCode: 'BQ1', bfNo: '101', bfCode: 'P101', ksCode: '', bz: '', zt: '1' },
  SysWardBed_SubmitForm: { bqCode: 'BQ1', bfCode: 'P101', cwCode: 'G1', cwmc: 'Giường 1', cwlx: '1', cwdj: '1', zt: '1' },
  ItemsType_SubmitForm: { ParentId: '', Name: 'Loại', Code: 'L1', Description: '', zt: '1' },
  SysChargeClassification_SubmitForm: { flCode: 'F1', flmc: 'Phí', ParentId: '', py: 'P', zt: '1' },
  SysAgriInsuranceChargeCategory_SubmitForm: { dlmc: 'Nông', dlCode: 'N1', py: 'N', mzzybz: '1', zt: '1' },
  SysMedicalRecordChargeCategory_SubmitForm: { dlmc: 'Bệnh án', dlCode: 'B1', py: 'B', zt: '1' },
  SysChargeCategoryTypeRelation_SubmitForm: { Type: '1', dlCode: 'F1', zt: '1' },
  SysMedicalOrderFrequency_SubmitForm: {
    yzpcCode: 'T1', yzpcmc: 'Ngày 3 lần', yzpcmcsm: 'mỗi ngày 3 lần',
    zxcs: '3', zxzq: '1', zxzqdw: '1', zbz: '1', zxsj: '8,12,20', zt: '1',
  },
};

const ID_FIELD: Record<string, string> = {
  SysMedicineUsage_SubmitForm: 'yfId',
  SysMedicineFormulation_SubmitForm: 'jxId',
  SysMedicineUnit_SubmitForm: 'ypdwId',
  SysMedicineClassification_SubmitForm: 'ypflId',
  SysMedicineStorageIOMode_SubmitForm: 'crkfsId',
  SysNation_SubmitForm: 'mzId',
  SysNationality_SubmitForm: 'gjId',
  SysTCMSyndrome_SubmitForm: 'zhId',
  SysDiagnosis_SubmitForm: 'zdId',
  SysDiagnosis_SurSubmitForm: 'id',
  SysWardRoom_SubmitForm: 'bfId',
  SysWardBed_SubmitForm: 'cwId',
  ItemsType_SubmitForm: 'Id',
  SysChargeClassification_SubmitForm: 'flId',
  SysAgriInsuranceChargeCategory_SubmitForm: 'dlId',
  SysMedicalRecordChargeCategory_SubmitForm: 'dlId',
  SysChargeCategoryTypeRelation_SubmitForm: 'Id',
  SysMedicalOrderFrequency_SubmitForm: 'yzpcId',
};

const STRING_KEY = new Set([
  'ItemsType_SubmitForm',
  'SysChargeCategoryTypeRelation_SubmitForm',
]);

describe('dot-2629 review110 catalog strict + A211', () => {
  it('bulk đúng 18 action, dispatch base-bff 1 import + 1 khối if trước tier1', () => {
    expect(CATALOG_STRICT_ACTIONS).toHaveLength(18);
    expect(Object.keys(CREATE).sort()).toEqual([...CATALOG_STRICT_ACTIONS].sort());
    const bff = read('src/lib/base-bff.ts');
    expect(bff.match(/catalog-submit-strict/g)).toHaveLength(2); // import + comment union
    expect(bff.match(/validateCatalogSubmitStrict\(/g)).toHaveLength(1);
    const strictAt = bff.indexOf('validateCatalogSubmitStrict(action, payload)');
    for (const tier1 of [
      'validateSysMedicineUsageSubmit(payload)',
      'validateSysDiagnosisSubmit(payload)',
      'validateSysWardBedSubmit(payload)',
      'validateItemsTypeSubmit(payload)',
      '? validateSysMedicalOrderFrequencySubmit',
    ]) {
      expect(strictAt).toBeGreaterThan(0);
      expect(strictAt).toBeLessThan(bff.indexOf(tier1));
    }
    for (const action of CATALOG_STRICT_ACTIONS) {
      expect(bff).toContain(`action === '${action}'`);
    }
  });

  it('tạo mới hợp lệ qua, audit/identity/top-level/entity lạ bị cắt mọi action', () => {
    for (const action of CATALOG_STRICT_ACTIONS) {
      const strictUnknown = [
        'SysTCMSyndrome_SubmitForm',
        'SysDiagnosis_SurSubmitForm',
        'SysWardBed_SubmitForm',
      ].includes(action);
      const payload: Record<string, unknown> = {
        ...AUDIT,
        scopeOrganizeId: 'org-khac',
        entityList: [{ Name: 'lạ' }],
        entity: {
          ...CREATE[action],
          ...AUDIT,
          ...(strictUnknown ? {} : { AllowEdit: '1', fieldLa: 'x' }),
        },
      };
      if (strictUnknown) {
        // Tier1 họ này chặn field lạ thay vì cắt lặng lẽ.
        expect(
          validateCatalogSubmitStrict(action, {
            entity: { ...CREATE[action], AllowEdit: true },
          }),
          `${action} field-la`,
        ).not.toBeNull();
        expect(
          validateCatalogSubmitStrict(action, {
            entity: { ...CREATE[action] },
            Entity: { ...CREATE[action] },
          }),
          `${action} entity-trung`,
        ).not.toBeNull();
      }
      expect(validateCatalogSubmitStrict(action, payload), action).toBeNull();
      expect(Object.keys(payload)).toEqual(['entity']);
      const entity = payload.entity as Record<string, unknown>;
      for (const cut of [...Object.keys(AUDIT), 'AllowEdit', 'fieldLa']) {
        expect(entity, `${action} ${cut}`).not.toHaveProperty(cut);
      }
      // Field form thật còn nguyên (px/zxcs chuẩn hóa số).
      for (const [k, v] of Object.entries(CREATE[action])) {
        const expected =
          k === 'px' || k === 'zxcs' || k === 'zxzq' ? Number(v) : v;
        expect(entity[k], `${action} ${k}`).toEqual(expected);
      }
    }
  });

  it('sửa hợp lệ: keyValue + entity-id khớp; orgScope "*" BFF cấp giữ, orgScope lạ cắt', () => {
    for (const action of CATALOG_STRICT_ACTIONS) {
      const key = STRING_KEY.has(action) ? 'guid-1' : '7';
      const payload: Record<string, unknown> = {
        keyValue: key,
        orgScope: '*',
        entity: { ...CREATE[action], [ID_FIELD[action]]: key },
      };
      expect(validateCatalogSubmitStrict(action, payload), action).toBeNull();
      expect(payload.orgScope).toBe('*');
      const bad: Record<string, unknown> = {
        entity: { ...CREATE[action] },
        orgScope: 'org-khac',
      };
      expect(validateCatalogSubmitStrict(action, bad), action).toBeNull();
      expect(bad).not.toHaveProperty('orgScope');
    }
  });

  it('alias lệch/rỗng-cạnh-thật, khóa lệch, entity-id tạo mới/lệch đều chặn', () => {
    // Alias field lệch nhau (Ent last-wins mơ hồ).
    expect(
      validateCatalogSubmitStrict('SysNation_SubmitForm', {
        entity: { mzCode: '01', MZCODE: '02', mzmc: 'Kinh', py: 'K' },
      }),
    ).not.toBeNull();
    // Alias rỗng cạnh giá trị thật.
    expect(
      validateCatalogSubmitStrict('SysNation_SubmitForm', {
        entity: { mzCode: '01', mzmc: 'Kinh', MZMC: '', py: 'K' },
      }),
    ).not.toBeNull();
    // Alias khớp nhau gộp canonical, qua.
    const merged: Record<string, unknown> = {
      entity: { mzCode: '01', MZCODE: '01', mzmc: 'Kinh', py: 'K', zt: '1', ZT: true },
    };
    expect(validateCatalogSubmitStrict('SysNation_SubmitForm', merged)).toBeNull();
    expect(merged.entity).toMatchObject({ mzCode: '01', zt: '1' });
    // Khóa sửa alias lệch + rỗng cạnh thật.
    expect(
      validateCatalogSubmitStrict('SysNation_SubmitForm', {
        keyValue: '7', id: '8', entity: { mzmc: 'Kinh' },
      }),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('SysNation_SubmitForm', {
        keyValue: '', id: '8', entity: { mzmc: 'Kinh' },
      }),
    ).not.toBeNull();
    // id đơn độc không thành khóa sửa họ KeyInt yzpcId/keyValue.
    expect(
      validateCatalogSubmitStrict('SysMedicalOrderFrequency_SubmitForm', {
        id: '7', entity: { ...CREATE.SysMedicalOrderFrequency_SubmitForm },
      }),
    ).not.toBeNull();
    // entity-id khi tạo mới / lệch khóa sửa.
    for (const action of CATALOG_STRICT_ACTIONS) {
      const key = STRING_KEY.has(action) ? 'guid-1' : '7';
      expect(
        validateCatalogSubmitStrict(action, {
          entity: { ...CREATE[action], [ID_FIELD[action]]: key },
        }),
        `${action} create-id`,
      ).not.toBeNull();
      expect(
        validateCatalogSubmitStrict(action, {
          keyValue: key,
          entity: {
            ...CREATE[action],
            [ID_FIELD[action]]: STRING_KEY.has(action) ? 'guid-2' : '8',
          },
        }),
        `${action} edit-id-lech`,
      ).not.toBeNull();
    }
  });

  it('sửa chỉ audit/field lạ, entity vắng/list/phẳng, px/zt lệch dạng đều chặn', () => {
    expect(
      validateCatalogSubmitStrict('ItemsType_SubmitForm', {
        keyValue: 'guid-1',
        entity: { Id: 'guid-1', ...AUDIT, fieldLa: 'x' },
      }),
    ).toBe('Vui lòng nhập ít nhất một trường trước khi lưu');
    for (const entity of [undefined, [], 'x', null]) {
      expect(
        validateCatalogSubmitStrict('SysNation_SubmitForm', { entity }),
      ).not.toBeNull();
    }
    expect(
      validateCatalogSubmitStrict('SysNation_SubmitForm', {
        entity: { mzCode: '01', mzmc: 'Kinh', py: 'K', px: '1.5' },
      }),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('SysNation_SubmitForm', {
        entity: { mzCode: '01', mzmc: 'Kinh', py: 'K', zt: 'la' },
      }),
    ).not.toBeNull();
    // Action ngoài bulk không đụng (tier1 họ khác giữ nguyên).
    const other: Record<string, unknown> = { entity: { Name: 'x' }, extra: 1 };
    expect(validateCatalogSubmitStrict('Staff_SubmitForm', other)).toBeNull();
    expect(other).toEqual({ entity: { Name: 'x' }, extra: 1 });
  });

  it('A211: form sửa Staff nối preview đúng action gốc, 0 dòng/upload blocked trung thực', async () => {
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('staffSignaturePreview');
    expect(crud).toContain('<StaffSignaturePreview');
    expect(crud).toContain('staffId={editingId}');
    expect(crud).toContain('organizeId={editingOrganizeId}');
    expect(crud).toContain('src.OrganizeId ?? row.OrganizeId');
    const page = read('src/app/to-chuc/nhan-vien/page.tsx');
    expect(page).toContain('staffSignaturePreview: true');
    const preview = read('src/app/to-chuc/nhan-vien/StaffSignaturePreview.tsx');
    expect(preview).toContain('Xem trước chữ ký:');
    expect(preview).toContain('Chữ ký điện tử (jpg/png)');
    expect(preview).toContain('staff-picture-empty');
    expect(preview).toContain('STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE');
    expect(preview).toContain('type="file"'); // dot-2779 preview local, không POST
    // Tạo mới chưa có keyValue: không gọi GetFormPicture.
    expect(preview).toContain('if (!staffId.trim()) return;');
    // Panel quan hệ giữ caller cũ với staffId.
    const relations = read('src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx');
    expect(relations).toContain('staffId={staff.id}');

    // Caller gọi đúng Staff_GetFormPicture + orgId/scope khớp;
    // 0 dòng (image null) -> null hiện trạng thái rỗng, không fake.
    const calls: string[] = [];
    const fetchFn = async (input: string) => {
      calls.push(input);
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: { image: null } }),
      } as Response;
    };
    await expect(fetchStaffPicture(fetchFn, 'staff-1', 'org-1')).resolves.toBeNull();
    expect(calls).toHaveLength(1);
    const url = new URL(calls[0], 'http://127.0.0.1');
    expect(url.searchParams.get('action')).toBe('Staff_GetFormPicture');
    expect(url.searchParams.get('keyValue')).toBe('staff-1');
    expect(url.searchParams.get('orgId')).toBe('org-1');
    expect(url.searchParams.get('scopeOrganizeId')).toBe('org-1');
    expect(pictureFromData({ image: '' })).toBeNull();
    expect(() => pictureFromData({ image: 'https://example.invalid/x.png' })).toThrow();
  });
});
