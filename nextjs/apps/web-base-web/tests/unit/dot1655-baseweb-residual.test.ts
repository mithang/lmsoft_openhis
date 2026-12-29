import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { sanitizeBasePayload } from '@/lib/base-actions';
import { isOptionalTextCleared } from '@/lib/optional-text-clear';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';

/**
 * dot-1655 — residual chắc chắn stacked dot-1644 (so form/grid HOSP gốc):
 * - Organize gjjgdm/ybxzqhCode/ybxzqhName: form + grid HOSP có, FE
 *   2 trang co-so thiếu; entity SysOrganizeEntity có 3 prop string,
 *   VO kế thừa entity, list CTE SELECT * Sys_Organize nên dữ liệu thật.
 * - SysDiagnosis zdmc_yb/zdCode_yb (form + grid HOSP) + mxb checkbox
 *   form-only "Bệnh mạn tính" checked như gốc (grid không có mxb nên
 *   hideInTable); entity có 3 prop, list select * xt_zd, API đã
 *   ApplyFlag mxb. gjybdm chẩn đoán bị comment ở cả form/grid gốc
 *   nên không mở; LanguageType/xnhybdm cũng comment gốc, không mở.
 * - Text tùy chọn xóa rỗng khi sửa gửi '' qua isOptionalTextCleared
 *   (dot-1571), BFF giữ '' như form gốc post rỗng.
 * - flCode/badlCode/nbdlCode không tự mở allowlist.
 */
describe('dot-1655 gốc Organize/SysDiagnosis + entity/SELECT/API', () => {
  it('Organize form+grid HOSP có gjjgdm/ybxzqhCode/ybxzqhName tùy chọn', () => {
    const form = readRepo(`${hosp}Organize/Form.cshtml`);
    const grid = readRepo(`${hosp}Organize/Index.cshtml`);
    for (const f of ['gjjgdm', 'ybxzqhCode', 'ybxzqhName']) {
      expect(form, f).toContain(`id="${f}" name="${f}" type="text" class="form-control"`);
      expect(grid, f).toMatch(new RegExp(`name: ["']${f}["']`));
    }
    expect(form).toContain('Mã quốc gia:');
    expect(form).toContain('Mã phân vùng hành chính BHYT:');
    expect(form).toContain('Tên phân vùng hành chính BHYT:');
    const ent = readRepo(`${infra}Domain/Entity/SystemManage/SysOrganizeEntity.cs`);
    for (const f of ['gjjgdm', 'ybxzqhCode', 'ybxzqhName']) {
      expect(ent, f).toContain(`public string ${f} { get; set; }`);
    }
    expect(readRepo(`${infra}Domain/ValueObjects/SysOrganizeVO.cs`)).toContain(
      'class SysOrganizeVO : SysOrganizeEntity',
    );
    expect(readRepo(`${infra}Repository/SystemManage/SysOrganizeRepo.cs`)).toContain('SELECT  *');
  });

  it('SysDiagnosis form+grid HOSP có zdmc_yb/zdCode_yb, mxb checkbox form-only', () => {
    const form = readRepo(`${hosp}SysDiagnosis/Form.cshtml`);
    const grid = readRepo(`${hosp}SysDiagnosis/Index.cshtml`);
    for (const f of ['zdmc_yb', 'zdCode_yb']) {
      expect(form, f).toContain(`id="${f}" name="${f}" type="text" class="form-control"`);
      expect(grid, f).toContain(`name: '${f}'`);
    }
    expect(form).toContain('Bệnh mạn tính:');
    expect(form).toContain('id="mxb" name="mxb" type="checkbox" checked="checked"');
    expect(grid).not.toContain("name: 'mxb'");
    // gjybdm bị comment ở form + grid gốc: không mở.
    expect(form).toContain('@*<tr>');
    expect(grid).toContain("//{ label: 'Mã quốc gia', name: 'gjybdm'");
    const ent = readRepo(`${infra}Domain/Entity/Settlement/SysDiagnosisEntity.cs`);
    for (const f of ['zdmc_yb', 'zdCode_yb', 'mxb']) {
      expect(ent, f).toContain(`public string ${f} { get; set; }`);
    }
    const repoSrc = readRepo(`${infra}Repository/Settlement/SysDiagnosisRepo.cs`);
    expect(repoSrc.match(/select \* from xt_zd/g)?.length).toBeGreaterThanOrEqual(2);
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    expect(api).toContain('ApplyFlag(entity, r, "mxb", keyValue.HasValue, "0")');
  });
});

describe('dot-1655 FE wire 2 trang co-so + chan-doan', () => {
  it('co-so + co-so/chi-tiet: 3 field text tùy chọn đúng thứ tự form gốc', () => {
    for (const p of ['src/app/co-so/page.tsx', 'src/app/co-so/chi-tiet/page.tsx']) {
      const page = read(p);
      expect(page, p).toContain("{ name: 'gjjgdm', label: 'Mã quốc gia', placeholder: 'Vui lòng nhập mã quốc gia' }");
      expect(page, p).toContain("{ name: 'ybxzqhCode', label: 'Mã phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập mã phân vùng' }");
      expect(page, p).toContain("{ name: 'ybxzqhName', label: 'Tên phân vùng hành chính BHYT', placeholder: 'Vui lòng nhập tên phân vùng' }");
      const order = ['Code', 'gjjgdm', 'CategoryCode', 'ybxzqhCode', 'ybxzqhName', 'TelePhone'].map(
        (f) => page.indexOf(`name: '${f}'`),
      );
      expect(order, p).toEqual([...order].sort((a, b) => a - b));
      expect(order.every((i) => i >= 0), p).toBe(true);
    }
  });

  it('chan-doan: zdmc_yb/zdCode_yb bảng+form, mxb checkbox hideInTable default 1', () => {
    const page = read('src/app/du-lieu-co-ban/chan-doan/page.tsx');
    expect(page).toContain("{ name: 'zdmc_yb', label: 'Chẩn đoán bản BHYT' }");
    expect(page).toContain("{ name: 'zdCode_yb', label: 'Mã bản BHYT' }");
    expect(page).toContain(
      "{ name: 'mxb', label: 'Bệnh mạn tính', type: 'checkbox', defaultValue: '1', hideInTable: true }",
    );
    const order = ['icd10fjm', 'zdmc_yb', 'zdCode_yb', 'py', 'zt', 'mxb', 'CreateTime'].map((f) =>
      page.indexOf(`name: '${f}'`),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect(page).not.toContain('gjybdm');
  });

  it('xóa thật text tùy chọn khi sửa; BFF giữ \'\'; mxb 0 giữ, fl/badl/nb null bỏ', () => {
    for (const f of ['gjjgdm', 'ybxzqhCode', 'ybxzqhName', 'zdmc_yb', 'zdCode_yb']) {
      expect(isOptionalTextCleared('id1', { name: f }, 'old', ''), f).toBe(true);
      expect(isOptionalTextCleared('', { name: f }, 'old', ''), f).toBe(false);
      expect(isOptionalTextCleared('id1', { name: f }, '', ''), f).toBe(false);
      const out = sanitizeBasePayload({ entity: { [f]: '' } }) as {
        entity: Record<string, unknown>;
      };
      expect(out.entity[f], f).toBe('');
    }
    expect(isOptionalTextCleared('id1', { name: 'mxb', type: 'checkbox' }, '1', '')).toBe(false);
    const out = sanitizeBasePayload({
      entity: { mxb: '0', flCode: null, badlCode: null, nbdlCode: null },
    }) as { entity: Record<string, unknown> };
    expect(out.entity['mxb']).toBe('0');
    expect(out.entity).not.toHaveProperty('flCode');
    expect(out.entity).not.toHaveProperty('badlCode');
    expect(out.entity).not.toHaveProperty('nbdlCode');
  });

  it('field comment gốc + flCode/badlCode/nbdlCode không khai ở trang đã sửa', () => {
    for (const p of [
      'src/app/co-so/page.tsx',
      'src/app/co-so/chi-tiet/page.tsx',
      'src/app/du-lieu-co-ban/chan-doan/page.tsx',
    ]) {
      const page = read(p);
      for (const f of ['flCode', 'badlCode', 'nbdlCode', 'LanguageType', 'xnhybdm']) {
        expect(page, `${p} ${f}`).not.toContain(`name: '${f}'`);
      }
    }
    expect(read('src/lib/base-actions.ts')).not.toContain(
      'SysChargeClassification_GetTreeSelectJson',
    );
  });
});
