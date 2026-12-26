import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateStaffSubmit } from '@/lib/staff-submit';
import { validateSysChargeCategoryTypeRelationSubmit } from '@/lib/sys-charge-category-type-relation-submit';
import { validateSysWardBedSubmit } from '@/lib/sys-ward-bed-submit';

/**
 * dot-2824 review148 slice6 X-22/X-23/X-36 (base 713ababc7,
 * 437/461, 24 PARTIAL): đóng họ dict-code còn lại từ residual
 * dot-2818 — cwdj (BedGrade, SysWardBed/Form), Type
 * (ChargeCateType, SysChargeCategoryTypeRelation/Form),
 * zc (DoctorTitle) + kflb (RehabTreatmentMethod, Staff/Form).
 * Giá trị là Code mục từ điển (ItemsData Code strict 'fk')
 * nhưng strict khai 'text' + tier1 không key-check nên mã rác
 * qua cả hai lớp. Senior tự approve: strict 'fk' + tier1
 * key-check như dot-2818, không ép enum/ASCII, tên khoảng
 * trắng giữ nguyên, rỗng tùy chọn = xóa chủ đích (zc/kflb),
 * bắt buộc giữ thông điệp cũ (cwdj/Type). Kiểm kê dictCode
 * toàn app: 10 field duy nhất, trước fk 6/10 -> 10/10.
 * X-36 count: lock a11y stale 13 -> 15 file thật (dot2626).
 */
const BAD = ['DC 01', 'DC,01', 'DC\u206001', 'ＤＣ０１', 'DC\u202e01', '&nbsp;', 'D'.repeat(257)];
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const staff = { gh: 'NV01', name: 'Nguyễn Văn A', py: 'NVA', zjlx: '1', gender: 'true' };
const bed = { bqCode: 'BQ01', bfCode: 'P01', cwCode: 'CW01', cwmc: 'Giường 1', cwlx: '1' };

describe('dot-2824 dict-code còn lại + count lock', () => {
  it('kiểm kê dictCode 10/10 strict fk; mẫu số 101/48/auditShape 39 giữ nguyên', () => {
    const fields = new Set<string>();
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) {
          for (const m of readFileSync(p, 'utf8').matchAll(/name:\s*'([^']+)'[^{}]{0,200}?dictCode:\s*'[^']+'/g)) fields.add(m[1]);
        }
      }
    };
    walk(join(appRoot, 'src/app'));
    walk(join(appRoot, 'src/components'));
    expect([...fields].sort()).toEqual(
      ['CategoryCode', 'Type', 'cwdj', 'kflb', 'sqlx', 'tsypbz', 'yptssx', 'zbbz', 'zc', 'zdlx'].sort(),
    );
    const strict = read('src/lib/core-submit-strict.ts') + read('src/lib/catalog-submit-strict.ts');
    for (const f of fields) expect(strict).toMatch(new RegExp(`\\['${f}', 'fk',`));
    expect(strict).not.toMatch(/\['(?:cwdj|Type|zc|kflb)', 'text',/);
    const ba = read('src/lib/base-actions.ts');
    const entries = [.../BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba)![1].matchAll(/'([^']+)':\s*'([^']+)'/g)];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
  });

  it('tier1 nhân viên: zc/kflb rác/số bị chặn mọi alias, rỗng xóa + mã hợp lệ + tên khoảng trắng qua', () => {
    for (const [field, label] of [['zc', 'Chức danh'], ['kflb', 'Loại phục hồi chức năng']] as const) {
      for (const bad of BAD) expect(validateStaffSubmit({ entity: { ...staff, [field]: bad } })).toBe(`Trường ${label} không hợp lệ`);
      expect(validateStaffSubmit({ entity: { ...staff, [field]: 123 } })).toBe(`Trường ${label} không hợp lệ`);
      expect(validateStaffSubmit({ entity: { ...staff, [field]: '' } })).toBeNull();
    }
    expect(validateStaffSubmit({ keyValue: 'x1', entity: { ZC: 'DC 01' } })).toBe('Trường Chức danh không hợp lệ');
    expect(validateStaffSubmit({ entity: { ...staff, zc: ' BS-01 ', kflb: 'KF/02.01', description: 'ghi chú có khoảng trắng' } })).toBeNull();
  });

  it('tier1 giường/quan hệ phí: cwdj/Type rác/số bị chặn, mã hợp lệ qua', () => {
    for (const bad of BAD) {
      expect(validateSysWardBedSubmit({ entity: { ...bed, cwdj: bad } })).toBe('Vui lòng nhập Cấp giường bệnh');
      expect(validateSysChargeCategoryTypeRelationSubmit({ entity: { Type: bad, dlCode: '01' } })).toBe('Vui lòng nhập Loại');
    }
    expect(validateSysWardBedSubmit({ entity: { ...bed, cwdj: 123 } })).toBe('Vui lòng nhập Cấp giường bệnh');
    expect(validateSysChargeCategoryTypeRelationSubmit({ entity: { Type: 123, dlCode: '01' } })).toBe('Vui lòng nhập Loại');
    expect(validateSysWardBedSubmit({ entity: { ...bed, cwdj: ' DJ-01 ' } })).toBeNull();
    expect(validateSysChargeCategoryTypeRelationSubmit({ entity: { Type: 'LX/01', dlCode: '01' } })).toBeNull();
  });

  it('strict: 4 field rác/số bị chặn, rỗng qua cho tier1 quyết, mã hợp lệ qua', () => {
    const cases: Array<[string, string, (a: string, p: Record<string, unknown>) => string | null]> = [
      ['SysWardBed_SubmitForm', 'cwdj', validateCatalogSubmitStrict],
      ['SysChargeCategoryTypeRelation_SubmitForm', 'Type', validateCatalogSubmitStrict],
      ['Staff_SubmitForm', 'zc', validateCoreSubmitStrict],
      ['Staff_SubmitForm', 'kflb', validateCoreSubmitStrict],
    ];
    for (const [action, field, fn] of cases) {
      for (const bad of BAD) expect(fn(action, { entity: { [field]: bad } })).not.toBeNull();
      expect(fn(action, { entity: { [field]: 123 } })).not.toBeNull();
      expect(fn(action, { entity: { [field]: '' } })).toBeNull();
      expect(fn(action, { entity: { [field]: ' DC-01 ' } })).toBeNull();
    }
  });
});
