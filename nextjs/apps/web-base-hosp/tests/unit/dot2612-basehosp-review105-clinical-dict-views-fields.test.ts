import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2612 review105 slice1 (X-02): đối chiếu field/label/
 * placeholder/keyword/required/cột lưới họ từ điển lâm sàng
 * SysDiagnosis (+Surgery) / SysMedicalOrderFrequency /
 * SysNation / SysNationality / AntibioticType / SysTCMSyndrome
 * (tiếp Staff dot-2560, Department/Organize dot-2563, Role/User
 * dot-2565, Duty/Module dot-2567, PharmacyDrugStorage dot-2570,
 * Charge dot-2573, Medicine dot-2576, ProductManage dot-2600,
 * Ward dot-2606, Items/Product dot-2609). 12 view Views + 8 view
 * Areas song song (Settlement SysDiagnosis/SysTCMSyndrome,
 * Sys SysNation/SysNationality Index+Form). Đích Next
 * /du-lieu-co-ban/chan-doan|chung-hau-dong-y|dan-toc|quoc-tich|
 * loai-khang-sinh, /thanh-toan/tan-suat-y-lenh. Quét .cshtml
 * thật + source Next.
 *
 * Lệch thật sửa ở dot này: chẩn đoán/phẫu thuật/tần suất/dân
 * tộc/quốc tịch thiếu placeholder form nên BaseCrudClient mặc
 * định trùng nhãn (placeholder ?? label), trong khi gốc
 * tên/mã "Vui lòng nhập tên/mã", mô tả tần suất
 * "VD:mỗi ngày 3 lần", còn lại placeholder="" hoặc không thuộc
 * tính; lưới chẩn đoán gốc wb/px hidden:true mà Next hiện cột
 * -> hideInTable (vẫn form/payload, wb/px Form root bị comment
 * @* *@, bản Settlement còn); cột px dân tộc/quốc tịch gốc cuối
 * lưới sau audit mà Next đứng trước zt -> px hideInTable +
 * bản sao hideInForm cuối fields[] (mẫu SysTCMSyndrome dot-2579).
 * AntibioticType (form không placeholder) + SysTCMSyndrome
 * (dot-2579) đã đúng, khóa lại. Nghiên cứu app tương tự:
 * OpenMRS/Bahmni concept dictionary (chẩn đoán ICD, dân tộc/
 * quốc tịch), OpenEMR/GNU Health danh mục lâm sàng + tần suất
 * y lệnh (nhãn rõ, placeholder gợi ý phân biệt nhãn, cột lưới
 * chỉ field lưới hiện gốc) — senior tự approve: placeholder/
 * keyword nguyên văn gốc, không trùng nhãn; nhãn rõ nghĩa đã
 * khóa cũ (Tên/Mã dân tộc, Tên/Mã quốc tịch, Tên tần suất) giữ
 * nguyên; required fail-closed giữ nguyên; không flow ghi mới,
 * không sửa BaseCrudClient/base-bff dùng chung.
 * Residual ghi docs/views-matrix.md mục họ này.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const matrix = src('docs/views-matrix.md');

const VIEWS = [
  'Views/SysDiagnosis/Index.cshtml',
  'Views/SysDiagnosis/Form.cshtml',
  'Views/SysDiagnosis/Surgery.cshtml',
  'Views/SysDiagnosis/SurgeryFrom.cshtml',
  'Views/SysMedicalOrderFrequency/Index.cshtml',
  'Views/SysMedicalOrderFrequency/Form.cshtml',
  'Views/SysNation/Index.cshtml',
  'Views/SysNationality/Index.cshtml',
  'Views/AntibioticType/AntibioticTypeQuerry.cshtml',
  'Views/AntibioticType/AntibioticTypeSettingForm.cshtml',
  'Views/SysTCMSyndrome/Index.cshtml',
  'Views/SysTCMSyndrome/Form.cshtml',
  'Areas/Settlement/Views/SysDiagnosis/Index.cshtml',
  'Areas/Settlement/Views/SysDiagnosis/Form.cshtml',
  'Areas/Settlement/Views/SysTCMSyndrome/Index.cshtml',
  'Areas/Settlement/Views/SysTCMSyndrome/Form.cshtml',
  'Areas/Sys/Views/SysNation/Index.cshtml',
  'Areas/Sys/Views/SysNation/Form.cshtml',
  'Areas/Sys/Views/SysNationality/Index.cshtml',
  'Areas/Sys/Views/SysNationality/Form.cshtml',
];

const placeholders = (s: string) =>
  [...s.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);
const gridCols = (s: string) =>
  [...s.matchAll(/label:\s*['"]([^'"]+)['"],\s*name:\s*['"]([^'"]+)['"]/g)].map(
    (m) => `${m[2]}:${m[1]}`,
  );

describe('dot-2612 review105 X-02 họ từ điển lâm sàng views/fields', () => {
  it('20 view gốc tồn tại, matrix có mục họ này', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain(
      '## X-02 họ SysDiagnosis/SysMedicalOrderFrequency/SysNation/SysNationality/AntibioticType/SysTCMSyndrome (review105, dot-2612)',
    );
  });

  it('SysDiagnosis Index/Form + Surgery: keyword/cột/placeholder gốc, Next nguyên văn + wb/px ẩn cột', () => {
    const idx = view('Views/SysDiagnosis/Index.cshtml');
    const form = view('Views/SysDiagnosis/Form.cshtml');
    const sur = view('Views/SysDiagnosis/Surgery.cshtml');
    const surForm = view('Views/SysDiagnosis/SurgeryFrom.cshtml');
    expect(placeholders(idx)).toEqual(['Tên/Mã/Mã đầu chữ']);
    expect(gridCols(idx)).toContain('zdmc:Tên chẩn đoán bản quốc gia lâm sàng');
    expect(idx).toContain("label: 'Mã Wubi', name: 'wb', width: 60, align: 'left', hidden: true");
    expect(idx).toContain("label: 'Thứ tự', name: 'px', width: 40, align: 'left', hidden: true");
    expect(form).toContain('id="zdmc" name="zdmc" type="text" class="form-control required" placeholder="Vui lòng nhập tên"');
    expect(form).toContain('id="zdCode" name="zdCode" type="text" class="form-control required" placeholder="Vui lòng nhập mã"');
    expect(form).toContain('@*<tr>');
    expect(placeholders(sur)).toEqual(['Tên/Mã/Mã đầu chữ']);
    expect(surForm).toContain('id="ssm" name="ssm" type="text" class="form-control required" placeholder="Vui lòng nhập mã"');
    expect(surForm).toContain('id="ssmc" name="ssmc" type="text" class="form-control required" placeholder="Vui lòng nhập tên"');
    const page = src('src/app/du-lieu-co-ban/chan-doan/page.tsx');
    expect(page).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(page).toContain("{ name: 'zdmc', label: 'Tên chẩn đoán bản quốc gia lâm sàng', required: true, placeholder: 'Vui lòng nhập tên' }");
    expect(page).toContain("{ name: 'zdCode', label: 'Mã chẩn đoán bản quốc gia lâm sàng', required: true, placeholder: 'Vui lòng nhập mã' }");
    for (const f of ['icd10', 'icd10fjm', 'zdmc_yb', 'zdCode_yb'])
      expect(page).toContain(`name: '${f}'`);
    expect(page).toContain("{ name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }");
    expect(page).toContain("{ name: 'wb', label: 'Mã Wubi', hideInTable: true, placeholder: '' }");
    expect(page).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }");
    expect(page).not.toContain("name: 'AllowEdit'");
    expect(page).toContain("{ name: 'ssm', label: 'Mã bản quốc gia lâm sàng', required: true, placeholder: 'Vui lòng nhập mã' }");
    expect(page).toContain("{ name: 'ssmc', label: 'Tên phẫu thuật bản quốc gia lâm sàng', required: true, hideInTable: true, placeholder: 'Vui lòng nhập tên' }");
    expect(page).toContain("{ name: 'ssm_yb', label: 'Mã phẫu thuật BHYT', hideInTable: true, placeholder: '' }");
    expect(page).toContain("{ name: 'ssmc_yb', label: 'Tên phẫu thuật BHYT', hideInTable: true, placeholder: '' }");
    expect(page).toContain("{ name: 'pym', label: 'Mã đầu chữ', required: true, placeholder: '' }");
  });

  it('SysMedicalOrderFrequency: keyword Mã/Tên, placeholder VD gốc, còn lại rỗng', () => {
    const idx = view('Views/SysMedicalOrderFrequency/Index.cshtml');
    const form = view('Views/SysMedicalOrderFrequency/Form.cshtml');
    expect(placeholders(idx)).toEqual(['Mã/Tên']);
    expect(gridCols(idx).slice(0, 4)).toEqual([
      'yzpcId:yzpcId', 'yzpcCode:Mã', 'yzpcmc:Tên tần suất', 'yzpcmcsm:Mô tả tên',
    ]);
    expect(placeholders(form)).toEqual(['VD:mỗi ngày 3 lần']);
    expect(form).toContain('id="yzpcmcsm" placeholder="VD:mỗi ngày 3 lần"');
    const page = src('src/app/thanh-toan/tan-suat-y-lenh/page.tsx');
    expect(page).toContain("keywordPlaceholder: 'Mã/Tên'");
    expect(page).toContain("{ name: 'yzpcCode', label: 'Mã', required: true, placeholder: '' }");
    expect(page).toContain("{ name: 'yzpcmc', label: 'Tên tần suất', required: true, placeholder: '' }");
    expect(page).toContain("{ name: 'yzpcmcsm', label: 'Mô tả tên', required: true, placeholder: 'VD:mỗi ngày 3 lần' }");
    expect(page).toContain("{ name: 'zxcs', label: 'Số lần thực hiện', type: 'number', step: '1', required: true, placeholder: '' }");
    expect(page).toContain("{ name: 'zxzq', label: 'Chu kỳ thực hiện', type: 'number', step: '1', required: true, placeholder: '' }");
    expect(page).toContain("{ name: 'zxsj', label: 'Thời gian thực hiện', required: true, placeholder: '' }");
  });

  it('SysNation/SysNationality: placeholder tên/mã gốc, px cột cuối lưới', () => {
    for (const [ent, code, name] of [
      ['SysNation', 'mzCode', 'mzmc'],
      ['SysNationality', 'gjCode', 'gjmc'],
    ] as const) {
      const idx = view(`Views/${ent}/Index.cshtml`);
      const form = view(`Areas/Sys/Views/${ent}/Form.cshtml`);
      expect(placeholders(idx)).toEqual(['Tên/Mã/Mã đầu chữ']);
      expect(gridCols(idx).at(-1)).toBe('px:Thứ tự');
      expect(form).toContain(`id="${name}" name="${name}" type="text" class="form-control required" placeholder="Vui lòng nhập tên"`);
      expect(form).toContain(`id="${code}" name="${code}" type="text" class="form-control required" placeholder="Vui lòng nhập mã"`);
      expect(form).toContain('id="zt" name="zt" type="checkbox" checked="checked"');
    }
    const nation = src('src/app/du-lieu-co-ban/dan-toc/page.tsx');
    expect(nation).toContain("{ name: 'mzmc', label: 'Tên dân tộc', required: true, placeholder: 'Vui lòng nhập tên' }");
    expect(nation).toContain("{ name: 'mzCode', label: 'Mã dân tộc', required: true, placeholder: 'Vui lòng nhập mã' }");
    expect(nation).toContain("{ name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }");
    expect(nation).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }");
    expect(nation).toContain("{ name: 'px', label: 'Thứ tự', hideInForm: true }");
    const nationality = src('src/app/du-lieu-co-ban/quoc-tich/page.tsx');
    expect(nationality).toContain("{ name: 'gjmc', label: 'Tên quốc tịch', required: true, placeholder: 'Vui lòng nhập tên' }");
    expect(nationality).toContain("{ name: 'gjCode', label: 'Mã quốc tịch', required: true, placeholder: 'Vui lòng nhập mã' }");
    expect(nationality).toContain("{ name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }");
    expect(nationality).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }");
    expect(nationality).toContain("{ name: 'px', label: 'Thứ tự', hideInForm: true }");
  });

  it('AntibioticType + SysTCMSyndrome đã đúng gốc, khóa lại', () => {
    const q = view('Views/AntibioticType/AntibioticTypeQuerry.cshtml');
    const f = view('Views/AntibioticType/AntibioticTypeSettingForm.cshtml');
    expect(gridCols(q)).toContain('typeName:Tên phân loại');
    expect(placeholders(f)).toEqual([]);
    expect(f).toContain('id="typeName" name="typeName"');
    const client = src('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
    expect(client).toContain('<span className="text-red-700">*</span> Tên phân loại');
    expect(client).not.toContain('placeholder=');
    const tcmForm = view('Views/SysTCMSyndrome/Form.cshtml');
    expect(placeholders(tcmForm)).toEqual(['Vui lòng nhập tên', 'Vui lòng nhập mã', '', '', '']);
    const tcm = src('src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx');
    expect(tcm).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(tcm).toContain("placeholder: 'Vui lòng nhập tên'");
    expect(tcm).toContain("placeholder: 'Vui lòng nhập mã'");
  });

  it('Areas song song Settlement/Sys ghi nhận khác biệt, không sao chép mù', () => {
    const sIdx = view('Areas/Settlement/Views/SysDiagnosis/Index.cshtml');
    expect(gridCols(sIdx)).toContain('zdmc:Tên');
    expect(gridCols(sIdx)).not.toContain('zdmc_yb:Chẩn đoán bản BHYT');
    const sForm = view('Areas/Settlement/Views/SysDiagnosis/Form.cshtml');
    expect(placeholders(sForm)).toEqual(['Vui lòng nhập tên', 'Vui lòng nhập mã', '', '', '', '', '']);
  });
});
