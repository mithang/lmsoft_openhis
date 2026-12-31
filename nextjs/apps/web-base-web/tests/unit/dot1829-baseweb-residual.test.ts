import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  codeDisplayLabel,
  isCodeSelectorCleared,
  isUnknownChangedCode,
  parseCodeSelectorOptions,
} from '@/lib/code-selector';
import { sanitizeBasePayload } from '@/lib/base-actions';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1829 — ybksbm "Mã khoa quốc gia" Department còn nhập tay ở FE
 * (dot-1613 thêm field text) trong khi form gốc HOSP
 * Department/Form.cshtml là ô text tùy chọn + floating selector
 * /ItemsData/GetSelectJson code="Occupation" (caption "Khoa quốc
 * gia", cột id "Mã khoa quốc gia"/text "Tên khoa quốc gia", chọn
 * ghi ybksbm=data-id; bindSelect cùng code đã comment bỏ). Nay
 * khai type select + codeSelector ItemsData_GetSelectJson
 * params code Occupation valueFields id labelFields text như
 * sqlx/zdlx (action đã allowlist 'rows' sẵn; dot-1842
 * fix-forward verify dot-1829 bổ sung 'ybksbm' vào allowlist
 * null-clear entity của base-actions.ts — bản dot-1829 ghi
 * "không sửa base-actions.ts" là thiếu bước này nên null xóa
 * bị sanitize bỏ): payload vẫn là mã ybksbm cũ, cột hiện
 * "Tên (mã)" khi tra được, mã cũ ngoài danh sách giữ nguyên
 * fail-soft (isUnknownChangedCode chỉ chặn mã mới lạ), chọn rỗng
 * khi sửa xóa thật null tường minh (isCodeSelectorCleared).
 * Không required như gốc, không mở flCode/badlCode/nbdlCode/
 * isKss/kssId, pin formFields(config.fields) giữ 8.
 */
describe('dot-1829 ybksbm selector Occupation gốc Department', () => {
  it('provenance: floating selector Occupation + backend id/text + allowlist sẵn', () => {
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Department/Form.cshtml',
    );
    expect(form).toContain(
      '<input type="text" id="ybksbm" name="ybksbm" class="form-control" />',
    );
    expect(form).toContain("$('#ybksbm').newtouchFloatingSelector({");
    expect(form).toContain("url: '/ItemsData/GetSelectJson'");
    expect(form).toContain(
      "return 'code=Occupation&keyword=' + $.trim($('#ybksbm').val());",
    );
    expect(form).toContain("$('#ybksbm').val($thistr.attr('data-id'));");
    expect(form).toContain("{ label: 'Mã khoa quốc gia', name: 'id'");
    expect(form).toContain("{ label: 'Tên khoa quốc gia', name: 'text'");
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    expect(api).toContain('ItemsData_GetSelectJson');
    expect(api).toContain('list.Add(new { id = item.Code, text = item.Name });');
    expect(read('src/lib/base-actions.ts')).toContain(
      "'ItemsData_GetSelectJson': 'rows',",
    );
  });

  it('FE khoa: ybksbm select codeSelector Occupation exact, không required, listAction giữ nguyên', () => {
    const page = read('src/app/du-lieu-co-ban/khoa/page.tsx');
    expect(page).toContain("listAction: 'Department_GetTreeGridJson'");
    expect(
      page.split(
        "{ name: 'ybksbm', label: 'Mã khoa quốc gia', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'Occupation' }, valueFields: ['id'], labelFields: ['text'] } }",
      ).length - 1,
    ).toBe(1);
    expect(page).not.toContain("{ name: 'ybksbm', label: 'Mã khoa quốc gia' }");
    expect(read('src/lib/code-selector.ts')).toContain('ybksbm (dot-1829');
  });

  it('selector: options id/text, cột Tên (mã), mã cũ lạ giữ, mã mới lạ chặn, xóa null', () => {
    const spec = { valueFields: ['id'], labelFields: ['text'] };
    const options = parseCodeSelectorOptions(
      [
        { id: 'A05.01', text: 'Khoa nội' },
        { id: 'KS18', text: 'Khoa ngoại' },
      ],
      spec,
    );
    expect(options.map((o) => o.value)).toEqual(['A05.01', 'KS18']);
    // Vòng 51 S4: dòng thiếu mã/tên không còn bỏ lặng.
    for (const bad of [[{ id: '', text: 'Thiếu mã' }], [{ id: 'X1' }]]) {
      expect(() => parseCodeSelectorOptions(bad, spec)).toThrow(
        'Dữ liệu danh sách chọn mã không hợp lệ',
      );
    }
    expect(codeDisplayLabel(options, 'A05.01')).toBe('Khoa nội (A05.01)');
    expect(codeDisplayLabel(options, 'ZZ99')).toBe('ZZ99');
    expect(codeDisplayLabel(options, '')).toBe('—');
    // Giữ nguyên mã cũ ngoài danh sách không chặn; đổi sang mã lạ chặn.
    expect(isUnknownChangedCode(options, 'ZZ99', 'ZZ99')).toBe(false);
    expect(isUnknownChangedCode(options, 'A05.01', 'KS18')).toBe(false);
    expect(isUnknownChangedCode(options, 'A05.01', 'ZZ99')).toBe(true);
    expect(isUnknownChangedCode(options, '', '')).toBe(false);
    // Chọn rỗng khi sửa + mã cũ có thật -> null tường minh xóa thật.
    expect(isCodeSelectorCleared('id1', undefined, 'A05.01', '')).toBe(true);
    expect(isCodeSelectorCleared('', undefined, 'A05.01', '')).toBe(false);
    expect(isCodeSelectorCleared('id1', undefined, '', '')).toBe(false);
    expect(isCodeSelectorCleared('id1', undefined, 'A05.01', 'KS18')).toBe(false);
  });

  it('fix-forward dot-1842: sanitize giữ entity.ybksbm null, null cấp cao/trong mảng vẫn bỏ', () => {
    expect(sanitizeBasePayload({ entity: { ybksbm: null } })).toEqual({
      entity: { ybksbm: null },
    });
    expect(
      sanitizeBasePayload({ entity: { ybksbm: null, Name: 'Khoa A' } }),
    ).toEqual({ entity: { ybksbm: null, Name: 'Khoa A' } });
    // Null ngoài entity cấp payload không được giữ theo.
    expect(sanitizeBasePayload({ ybksbm: null })).toEqual({});
    expect(
      sanitizeBasePayload({ rows: [{ entity: { ybksbm: null } }] }),
    ).toEqual({ rows: [{ entity: {} }] });
    expect(read('src/lib/base-actions.ts')).toContain("'ybksbm'");
  });

  it('pin formFields=9, blocked vắng mặt ở trang khoa', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.split('formFields(config.fields)').length - 1).toBe(9);
    const page = read('src/app/du-lieu-co-ban/khoa/page.tsx');
    for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(page, blocked).not.toContain(`name: '${blocked}'`);
    }
  });
});
