import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { sanitizeBasePayload } from '@/lib/base-actions';
import { optionalNumberClearValue } from '@/lib/optional-number-clear';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views/';
const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';

/**
 * dot-1644 — residual chắc chắn stacked dot-1635:
 * - Xóa thật field number tùy chọn: form gốc post rỗng ghi đè, FE cũ
 *   bỏ field rỗng nên Ent overlay giữ giá trị cũ (residual dot-1635
 *   ghi riêng sn). Nullable px/cxjje/dwjls/duration/mrjl/kcyjz/dcxl/
 *   mbxl sửa+xóa gửi null tường minh; sn (JS gốc rỗng -> 0) và
 *   zfbl/pfj (decimal non-nullable entity/VO) gửi 0.
 * - Input number allowNegative (zfbl âm = tự trả định mức) bỏ min=0
 *   cứng (spinner/:invalid lệch), number thường giữ min=0.
 * - flCode/badlCode/nbdlCode không tự mở allowlist.
 */
describe('dot-1644 gốc: sn JS rỗng -> 0, type đích nullable/non-nullable', () => {
  it('ChargeCategory form JS ép sn rỗng thành 0', () => {
    const form = readRepo(`${hosp}ChargeCategory/Form.cshtml`);
    expect(form).toContain('if (postData.sn == "" || postData.sn == null)');
    expect(form).toContain('postData.sn = 0;');
    const ent = readRepo(`${infra}Domain/Entity/Settlement/SysChargeCategoryEntity.cs`);
    expect(ent).toContain('public decimal? sn { get; set; }');
    expect(ent).toContain('public int? px { get; set; }');
  });

  it('zfbl/pfj decimal non-nullable, còn lại nullable', () => {
    const charge = readRepo(`${infra}Domain/Entity/Settlement/SysChargeItemEntity.cs`);
    expect(charge).toContain('public decimal zfbl { get; set; }');
    expect(charge).toContain('public decimal? cxjje { get; set; }');
    expect(charge).toContain('public int? dwjls { get; set; }');
    expect(charge).toContain('public int? duration { get; set; }');
    const vo = readRepo(`${infra}Domain/ValueObjects/SysMedicineVO.cs`);
    expect(vo).toContain('public decimal pfj { get; set; }');
    expect(vo).toContain('public decimal zfbl { get; set; }');
    expect(vo).toContain('public decimal? mrjl { get; set; }');
    expect(vo).toContain('public decimal? dcxl { get; set; }');
    expect(vo).toContain('public decimal? mbxl { get; set; }');
    expect(vo).toContain('public int? kcyjz { get; set; }');
    expect(vo).toContain('public int? px { get; set; }');
  });
});

describe('dot-1644 optionalNumberClearValue', () => {
  const num = (name: string, extra: object = {}) => ({ name, type: 'number', ...extra });

  it('nullable: sửa + cũ có thật + xóa rỗng -> null; tạo mới/cũ rỗng/còn giá trị -> undefined', () => {
    for (const f of ['px', 'cxjje', 'dwjls', 'duration', 'mrjl', 'kcyjz', 'dcxl', 'mbxl']) {
      expect(optionalNumberClearValue('7', num(f), '3', ''), f).toBeNull();
      expect(optionalNumberClearValue('7', num(f), '0', '  '), f).toBeNull();
      expect(optionalNumberClearValue('', num(f), '', ''), f).toBeUndefined();
      expect(optionalNumberClearValue('7', num(f), '', ''), f).toBeUndefined();
      expect(optionalNumberClearValue('7', num(f), '3', '4'), f).toBeUndefined();
    }
  });

  it('zero: sn/zfbl/pfj rỗng -> 0 cả tạo mới lẫn sửa; còn giá trị giữ nguyên', () => {
    for (const f of ['sn', 'zfbl', 'pfj']) {
      expect(optionalNumberClearValue('', num(f), '', ''), f).toBe(0);
      expect(optionalNumberClearValue('7', num(f), '1.5', ''), f).toBe(0);
      expect(optionalNumberClearValue('7', num(f), '-2300', '-2300'), f).toBeUndefined();
    }
  });

  it('required/createOnly/submitAs/không phải number/ngoài tập -> undefined', () => {
    expect(optionalNumberClearValue('7', num('px', { required: true }), '3', '')).toBeUndefined();
    expect(optionalNumberClearValue('7', num('px', { createOnly: true }), '3', '')).toBeUndefined();
    expect(optionalNumberClearValue('7', num('px', { submitAs: 'x.px' }), '3', '')).toBeUndefined();
    expect(optionalNumberClearValue('7', { name: 'px', type: 'text' }, '3', '')).toBeUndefined();
    expect(optionalNumberClearValue('7', num('dj', { required: true }), '3', '')).toBeUndefined();
    expect(optionalNumberClearValue('7', num('unknownNumber'), '3', '')).toBeUndefined();
  });
});

describe('dot-1644 wire BaseCrudClient + BFF sanitize + min allowNegative', () => {
  it('BaseCrudClient wire helper sau optional-text, min bỏ 0 khi allowNegative', () => {
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain("import { optionalNumberClearValue } from '@/lib/optional-number-clear';");
    expect(crud).toContain('const clearValue = optionalNumberClearValue(editingId, f, initialForm[f.name], form[f.name]);');
    expect(crud).toContain('if (clearValue !== undefined) entity[f.name] = clearValue;');
    // zfbl âm hợp lệ: allowNegative không còn min=0 cứng; number thường giữ min=0.
    expect(crud).toContain("min={f.type === 'number' ? (f.positiveInteger ? 1 : f.allowNegative ? -79228162514264337593543950335 : 0) : undefined}"); // dot-1745: positiveInteger min=1; dot-1906: allowNegative min=-decimal.MaxValue thay undefined
    expect(crud).not.toContain("min={f.type === 'number' ? 0 : undefined}");
    const thuPhi = read('src/app/danh-muc-thu-phi/page.tsx');
    const thuoc = read('src/app/danh-muc-thuoc/page.tsx');
    expect(thuPhi).toContain("{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', allowNegative: true, hideInTable: true }");
    expect(thuoc).toContain("allowNegative: true }");
  });

  it('sanitize giữ null hẹp 8 field nullable trong entity, bỏ null khác', () => {
    const out = sanitizeBasePayload({
      entity: {
        px: null, cxjje: null, dwjls: null, duration: null,
        mrjl: null, kcyjz: null, dcxl: null, mbxl: null,
        sn: 0, zfbl: 0, pfj: 0,
        flCode: null, badlCode: null, nbdlCode: null, unknown: null,
      },
      px: null,
    }) as { entity: Record<string, unknown> };
    for (const f of ['px', 'cxjje', 'dwjls', 'duration', 'mrjl', 'kcyjz', 'dcxl', 'mbxl']) {
      expect(out.entity[f], f).toBeNull();
    }
    expect(out.entity['sn']).toBe(0);
    expect(out.entity['zfbl']).toBe(0);
    expect(out.entity['pfj']).toBe(0);
    expect(out.entity).not.toHaveProperty('flCode');
    expect(out.entity).not.toHaveProperty('badlCode');
    expect(out.entity).not.toHaveProperty('nbdlCode');
    expect(out.entity).not.toHaveProperty('unknown');
    expect(out).not.toHaveProperty('px');
  });

  it('flCode/badlCode/nbdlCode không khai field ở 3 trang, allowlist không mở', () => {
    for (const p of [
      'src/app/danh-muc-thu-phi/page.tsx',
      'src/app/danh-muc-thuoc/page.tsx',
      'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
    ]) {
      const page = read(p);
      for (const f of ['flCode', 'badlCode', 'nbdlCode']) {
        expect(page, `${p} ${f}`).not.toContain(`name: '${f}'`);
      }
    }
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
  });
});
