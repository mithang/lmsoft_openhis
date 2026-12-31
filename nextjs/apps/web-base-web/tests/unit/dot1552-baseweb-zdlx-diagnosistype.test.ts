import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import {
  codeDisplayLabel,
  isCodeSelectorCleared,
  isUnknownChangedCode,
  parseCodeSelectorOptions,
} from '@/lib/code-selector';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const itemsSpec = { valueFields: ['id'], labelFields: ['text'] };

/**
 * dot-1552 — residual chắc chắn cùng mẫu sqlx (dot-1543), endpoint
 * ItemsData_GetSelectJson đã allowlist 'rows' sẵn, không mở
 * allowlist mới: zdlx "Loại chẩn đoán" SysDiagnosis (Base.Web gốc)
 * select tùy chọn code=DiagnosisType mà CRUD Next chưa có field,
 * kèm icd10fjm "ICD10 Mã bổ sung" form/grid gốc đều có mà Next
 * thiếu → selector hiện tên gửi mã, chọn rỗng khi sửa xóa thật
 * null tường minh. flCode (chờ parent/user duyệt allowlist) và
 * zhxz giữ nguyên, không tự quyết.
 */
describe('dot-1552 BaseWeb zdlx DiagnosisType + icd10fjm', () => {
  it('gốc Base.Web: zdlx select không required DiagnosisType, icd10fjm text, grid có cả hai', () => {
    const form = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysDiagnosis/Form.cshtml',
    );
    expect(form).toContain('<select id="zdlx" name="zdlx" class="form-control">');
    expect(form).toContain('url: "/ItemsData/GetSelectJson"');
    expect(form).toContain('param: { code: "DiagnosisType" }');
    expect(form).toContain('<input id="icd10fjm" name="icd10fjm" type="text"');
    const index = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysDiagnosis/Index.cshtml',
    );
    expect(index).toContain('{ label: "Loại chẩn đoán", name: "zdlx"');
    expect(index).toContain("{ label: 'ICD10 Mã bổ sung', name: 'icd10fjm'");
    // Entity backend có cả hai field string; submit Ent overlay
    const entity = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysDiagnosisEntity.cs',
    );
    expect(entity).toContain('public string zdlx { get; set; }');
    expect(entity).toContain('public string icd10fjm { get; set; }');
    // Allowlist sẵn có action này; flCode vẫn chưa được mở
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'ItemsData_GetSelectJson': 'rows'");
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
  });

  it('wire CRUD chẩn đoán: zdlx selector tùy chọn + icd10fjm, payload giữ mã', () => {
    const page = read('src/app/du-lieu-co-ban/chan-doan/page.tsx');
    expect(page).toContain(
      "{ name: 'zdlx', label: 'Loại chẩn đoán', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'DiagnosisType' }, valueFields: ['id'], labelFields: ['text'] } }",
    );
    expect(page).not.toContain("name: 'zdlx', label: 'Loại chẩn đoán', type: 'select', required");
    expect(page).toContain("{ name: 'icd10fjm', label: 'ICD-10 mã bổ sung' }");
  });

  it('options ItemsData: hiện Tên (mã), mã lạ giữ mã, đổi mã lạ bị chặn; vòng51 dòng hỏng ném lỗi', () => {
    const opts = parseCodeSelectorOptions(
      [
        { id: '1', text: 'Chẩn đoán Tây y' },
        { id: '2', text: 'Chẩn đoán Đông y' },
      ],
      itemsSpec,
    );
    expect(opts.map((o) => [o.value, o.label])).toEqual([
      ['1', 'Chẩn đoán Tây y (1)'],
      ['2', 'Chẩn đoán Đông y (2)'],
    ]);
    expect(codeDisplayLabel(opts, '1')).toBe('Chẩn đoán Tây y (1)');
    expect(codeDisplayLabel(opts, 'LA')).toBe('LA');
    expect(codeDisplayLabel(opts, '')).toBe('—');
    expect(isUnknownChangedCode(opts, 'LA', 'LA')).toBe(false);
    expect(isUnknownChangedCode(opts, '1', 'LA')).toBe(true);
    expect(isUnknownChangedCode(opts, '1', '')).toBe(false);
    for (const bad of [
      [
        { id: '1', text: 'Chẩn đoán Tây y' },
        { id: '1', text: 'Tên khác' },
      ],
      [{ id: '', text: 'Thiếu mã' }],
      [null],
    ]) {
      expect(() => parseCodeSelectorOptions(bad, itemsSpec)).toThrow(
        'Dữ liệu danh sách chọn mã không hợp lệ',
      );
    }
  });

  it('zdlx xóa thật: chọn rỗng khi sửa → entity.zdlx null qua sanitize hẹp', () => {
    expect(isCodeSelectorCleared('9', undefined, '1', '')).toBe(true);
    expect(isCodeSelectorCleared('', undefined, '1', '')).toBe(false); // tạo mới
    expect(isCodeSelectorCleared('9', true, '1', '')).toBe(false); // required không áp zdlx
    expect(isCodeSelectorCleared('9', undefined, '', '')).toBe(false); // cũ đã rỗng
    expect(isCodeSelectorCleared('9', undefined, '1', '2')).toBe(false);

    const out = sanitizeBasePayload({
      keyValue: '9',
      zdlx: null,
      entity: { zdCode: 'A01', zdlx: null, icd10fjm: null, bz: null },
      items: [{ zdlx: null }],
    });
    expect(out).toEqual({
      keyValue: '9',
      entity: { zdCode: 'A01', zdlx: null },
      items: [{}],
    });
    expect(sanitizeBasePayload({ entity: { zdlx: '1', icd10fjm: 'A01.1' } })).toEqual({
      entity: { zdlx: '1', icd10fjm: 'A01.1' },
    });
  });

  it('flCode/zhxz không đụng', () => {
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
  });
});
