import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import {
  checkedCodeOptionsOrNull,
  isCodeSelectorCleared,
  parseCodeSelectorOptions,
} from '@/lib/code-selector';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const spec = { valueFields: ['value'], labelFields: ['text'] };

/**
 * dot-1533 — (1) flCode/ypcd đối chiếu lại: cả hai blocked, giữ mã,
 * không mở allowlist đoán, không fake tên; (2) residual chắc chắn
 * zxks: form gốc SysChargeItem select tùy chọn Department (action
 * allowlist sẵn) mà form CRUD Next chưa có field → selector hiện
 * tên gửi mã + chọn rỗng xóa thật null tường minh; (3) lỗ dot-1525
 * loadCheckPanel ready bất kể shape → strict: shape hỏng error
 * khóa Lưu, cây [] thật vẫn ready. zhxz không đụng.
 */
describe('dot-1533 flCode/ypcd blocked + zxks selector + checked strict', () => {
  it('flCode: endpoint gốc có thật nhưng action chưa allowlist → giữ mã, không tự mở', () => {
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysChargeItem/Form.cshtml',
    );
    // Form gốc không có field flCode; zxks là select tùy chọn Department
    expect(form).not.toContain('id="flCode"');
    expect(form).toContain('<select id="zxks" name="zxks" class="form-control">');
    expect(form).toContain('url: "/Department/GetTreeSelectJson?organizeId=" + organizeId');
    const ctrl = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Controllers/Settlement/SysChargeClassificationController.cs',
    );
    expect(ctrl).toContain('treeModel.id = item.flCode;');
    expect(ctrl).toContain('treeModel.text = item.flmc;');
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    expect(api).toContain('[HttpPost("SysChargeClassification_GetTreeSelectJson")]');
    // Allowlist sẵn KHÔNG có action này → không gọi, không mở đoán
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    expect(detail).not.toContain('fetchChargeClassification');
  });

  it('ypcd: entity int? không comment/selector/dictionary → giữ Xuất xứ (mã)', () => {
    const ent = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicinePropertyEntity.cs',
    );
    expect(ent).toContain('public int? ypcd { get; set; }');
    const drug = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(drug).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");
    expect(drug).not.toContain('ypcdNames');
    const lookups = read('src/lib/code-lookups.ts');
    expect(lookups).toContain('dot-1533 đối chiếu lại cả hai, vẫn blocked');
  });

  it('checked strict discriminating: [] thật ready, shape hỏng null (error khóa Lưu)', () => {
    // Cây rỗng thật + cây hợp lệ → options (ready)
    expect(checkedCodeOptionsOrNull([], spec)).toEqual([]);
    expect(
      checkedCodeOptionsOrNull([{ text: 'Uống', value: 'U', checkstate: 1 }], spec),
    ).toEqual([{ value: 'U', label: 'Uống (U)', name: 'Uống', checked: true }]);
    // Non-array → null, không phải [] giả
    expect(checkedCodeOptionsOrNull(null, spec)).toBeNull();
    expect(checkedCodeOptionsOrNull(undefined, spec)).toBeNull();
    expect(checkedCodeOptionsOrNull({ rows: [] }, spec)).toBeNull();
    expect(checkedCodeOptionsOrNull('U', spec)).toBeNull();
    // Mảng không rỗng parse 0 options (node hỏng/mơ hồ hết) → null
    expect(checkedCodeOptionsOrNull([{ text: '', value: '' }], spec)).toBeNull();
    expect(checkedCodeOptionsOrNull([null, 42, 'x'], spec)).toBeNull();
    expect(
      checkedCodeOptionsOrNull(
        [
          { text: 'Tên A', value: 'X', checkstate: 1 },
          { text: 'Tên B', value: 'X', checkstate: 0 },
        ],
        spec,
      ),
    ).toBeNull();
    // Wire: loadCheckPanel throw khi null → catch set error; Lưu gated ready
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('const options = checkedCodeOptionsOrNull(data, spec);');
    expect(client).toContain('if (!options) throw');
    expect(client).toContain("aria-disabled={checkState !== 'ready' || checkSaving || saving || actionBusy}");
    expect(client).toContain('if (!checkPanel || checkState !== \'ready\' || checkSavingRef.current) return;');
  });

  it('zxks selector: hiện tên khoa (mã), gửi mã, mã cũ ngoài cây giữ lựa chọn', () => {
    const opts = parseCodeSelectorOptions(
      [
        { id: 'K01', text: 'Khoa Nội', value: 'K01', parentId: null },
        { id: 'K02', text: 'Khoa Ngoại', value: 'K02', parentId: 'K01' },
      ],
      { valueFields: ['id', 'value'], labelFields: ['text'], tree: true },
    );
    expect(opts.map((o) => [o.value, o.label])).toEqual([
      ['K01', 'Khoa Nội (K01)'],
      ['K02', '— Khoa Ngoại (K02)'],
    ]);
    const page = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(page).toContain(
      "{ name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', codeSelector: { action: 'Department_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }",
    );
    // Tùy chọn như gốc: không required
    expect(page).not.toContain("name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', required");
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'Department_GetTreeSelectJson': 'rows'");
  });

  it('zxks xóa thật: chọn rỗng khi sửa → entity.zxks null qua sanitize, còn lại giữ nguyên', () => {
    expect(isCodeSelectorCleared('12', undefined, 'K01', '')).toBe(true);
    expect(isCodeSelectorCleared('12', undefined, 'K01', '  ')).toBe(true);
    expect(isCodeSelectorCleared('', undefined, 'K01', '')).toBe(false); // tạo mới
    expect(isCodeSelectorCleared('12', true, 'K01', '')).toBe(false); // required
    expect(isCodeSelectorCleared('12', undefined, '', '')).toBe(false); // cũ đã rỗng
    expect(isCodeSelectorCleared('12', undefined, 'K01', 'K02')).toBe(false);
    expect(isCodeSelectorCleared('12', undefined, 'K01', 'K01')).toBe(false);

    const out = sanitizeBasePayload({
      keyValue: '12',
      zxks: null,
      entity: { sfxmCode: 'XM01', zxks: null, ParentId: null, bz: null, OrganizeId: 'org-khac' },
      items: [{ zxks: null }],
    });
    expect(out).toEqual({
      keyValue: '12',
      entity: { sfxmCode: 'XM01', zxks: null, ParentId: null },
      items: [{}],
    });
    expect(sanitizeBasePayload({ entity: { zxks: 'K01' } })).toEqual({
      entity: { zxks: 'K01' },
    });

    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain(
      'isCodeSelectorCleared(editingId, f.required, initialForm[f.name], form[f.name])',
    );
    expect(client).toContain('entity[f.name] = null;');
    // Backend Ent overlay: vắng mặt giữ cũ, null tường minh xóa
    const base = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs',
    );
    expect(base).toContain('field null tường minh thì xóa');
  });

  it('zhxz không đụng (vendor/user pending)', () => {
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
  });
});
