import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2570 review91 slice1 (X-02): đối chiếu field/label/placeholder/
 * validation từng view họ catalog dược PharmacyDrugStorage (tiếp
 * Staff dot-2560, Department/Organize dot-2563, Role/User dot-2565,
 * Duty/Module dot-2567). 15 view gốc: Areas/PharmacyDrugStorage
 * SysMedicineClassification Index/Form, SysMedicineFormulation
 * Index/Form/CorrelationUsage, SysMedicineStorageIOMode Index/Form,
 * SysMedicineUnit Index/Form, SysMedicineUsage Index/Form + 4 bản
 * mirror Views/<họ>/Index. Đích Next: /du-lieu-co-ban/phan-loai-thuoc,
 * dang-bao-che, phuong-thuc-nhap-xuat, don-vi-thuoc, cach-dung-thuoc.
 * Quét .cshtml thật + source Next.
 *
 * Lệch thật sửa ở dot này: cả 5 trang thiếu placeholder form nên
 * BaseCrudClient mặc định trùng nhãn, trong khi Form gốc
 * Classification/Formulation/StorageIOMode/Unit có "Vui lòng nhập
 * tên/mã" cho Tên/Mã và placeholder rỗng cho Mã đầu chữ/Ghi chú/
 * Thứ tự; Form Usage gốc không có thuộc tính placeholder nào (rỗng)
 * cho Tên/Mã/Mã đầu chữ.
 * Senior tự approve: placeholder/keyword là gợi ý nguyên văn gốc,
 * không trùng nhãn (pattern form admin HIS hiện đại, tiền lệ
 * dot-2560/2563/2565/2567); nhãn rõ nghĩa đã khóa cũ (Usage "Mã cách
 * dùng"/"Tên cách dùng" theo Views Index) giữ; required fail-closed
 * giữ nguyên (kể cả bz Classification: Form gốc class required dù
 * không dấu *).
 * Residual ghi docs/views-matrix.md mục PharmacyDrugStorage: thứ tự
 * một fields[] so với Form/Index hai bản mirror lệch nhau, keyword
 * Areas Formulation/Usage lệch bản Views, cột py Usage nhãn "Pinyin"
 * ở Areas Index và không có ở Views Index, audit Creator/LastModifier
 * chỉ ở bản Views của Formulation/Unit/Usage.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const page = (slug: string) =>
  src(`src/app/du-lieu-co-ban/${slug}/page.tsx`);
const matrix = src('docs/views-matrix.md');

const AREAS = 'Areas/PharmacyDrugStorage/Views';
const VIEWS = [
  `${AREAS}/SysMedicineClassification/Index.cshtml`,
  `${AREAS}/SysMedicineClassification/Form.cshtml`,
  `${AREAS}/SysMedicineFormulation/Index.cshtml`,
  `${AREAS}/SysMedicineFormulation/Form.cshtml`,
  `${AREAS}/SysMedicineFormulation/CorrelationUsage.cshtml`,
  `${AREAS}/SysMedicineStorageIOMode/Index.cshtml`,
  `${AREAS}/SysMedicineStorageIOMode/Form.cshtml`,
  `${AREAS}/SysMedicineUnit/Index.cshtml`,
  `${AREAS}/SysMedicineUnit/Form.cshtml`,
  `${AREAS}/SysMedicineUsage/Index.cshtml`,
  `${AREAS}/SysMedicineUsage/Form.cshtml`,
  'Views/SysMedicineClassification/Index.cshtml',
  'Views/SysMedicineFormulation/Index.cshtml',
  'Views/SysMedicineUnit/Index.cshtml',
  'Views/SysMedicineUsage/Index.cshtml',
];

function formLabels(cshtml: string): string[] {
  return [...cshtml.matchAll(/class="formTitle"[^>]*>([\s\S]*?)<\/(?:th|td)>/g)].map(
    (m) =>
      m[1]
        .replace(/<[^>]+>/g, '')
        .replace(/\*/g, '')
        .trim()
        .replace(/:$/, ''),
  );
}

function gridCols(cshtml: string): string[] {
  return [...cshtml.matchAll(/label: ['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

describe('dot2570 X-02 họ PharmacyDrugStorage views fields', () => {
  it('15 view gốc tồn tại và matrix có mục X-02 họ PharmacyDrugStorage', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain(
      '## X-02 họ PharmacyDrugStorage (review91, dot-2570)',
    );
    for (const v of VIEWS) {
      expect(matrix, v).toContain(v.replace('Views/', ''));
    }
  });

  it('Classification: Form nhãn/required/placeholder + Index keyword/cột khớp phan-loai-thuoc', () => {
    const form = view(`${AREAS}/SysMedicineClassification/Form.cshtml`);
    expect(formLabels(form)).toEqual([
      'Tên',
      'Mã',
      'Mã đầu chữ',
      'Ghi chú',
      'Thứ tự',
      'Trạng thái',
    ]);
    expect(form).toMatch(
      /id="ypflmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="ypflCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/id="py"[^>]*class="form-control required" placeholder=""/);
    // bz: class required dù nhãn không dấu * — Next required giữ fail-closed.
    expect(form).toMatch(/id="bz"[^>]*class="form-control required" placeholder=""/);
    expect(form).toMatch(/id="px"[^>]*class="form-control" placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    const p = page('phan-loai-thuoc');
    expect(p).toContain(
      "name: 'ypflmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'ypflCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'py', label: 'Mã đầu chữ', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'bz', label: 'Ghi chú', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("name: 'zt', label: 'Hiệu lực'");
    for (const rel of [
      `${AREAS}/SysMedicineClassification/Index.cshtml`,
      'Views/SysMedicineClassification/Index.cshtml',
    ]) {
      const index = view(rel);
      expect(index, rel).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
      for (const col of gridCols(index).filter((c) => c !== 'Khóa chính')) {
        expect(p, `${rel} ${col}`).toContain(`label: '${col}'`);
      }
    }
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
  });

  it('Formulation: Form/CorrelationUsage + Index hai bản khớp dang-bao-che', () => {
    const form = view(`${AREAS}/SysMedicineFormulation/Form.cshtml`);
    expect(formLabels(form)).toEqual([
      'Tên',
      'Mã',
      'Mã đầu chữ',
      'Thứ tự',
      'Trạng thái',
    ]);
    expect(form).toMatch(
      /id="jxmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="jxCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/id="py"[^>]*class="form-control required" placeholder=""/);
    expect(form).toMatch(/id="px"[^>]*class="form-control" placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    const corr = view(`${AREAS}/SysMedicineFormulation/CorrelationUsage.cshtml`);
    expect(corr).toContain('GetDosageTree');
    expect(corr).toContain('submitUsage?jxCode=');
    const p = page('dang-bao-che');
    expect(p).toContain(
      "name: 'jxmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'jxCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'py', label: 'Mã đầu chữ', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '', hideInTable: true",
    );
    expect(p).toContain('medicineDosageTree: true');
    // Views Index keyword Tên/Mã/Mã đầu chữ (Areas chỉ Tên/Mã — residual);
    // cột cả hai bản đều có trong fields[].
    expect(view('Views/SysMedicineFormulation/Index.cshtml')).toContain(
      'placeholder="Tên/Mã/Mã đầu chữ"',
    );
    expect(view(`${AREAS}/SysMedicineFormulation/Index.cshtml`)).toContain(
      'placeholder="Tên/Mã"',
    );
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    for (const rel of [
      `${AREAS}/SysMedicineFormulation/Index.cshtml`,
      'Views/SysMedicineFormulation/Index.cshtml',
    ]) {
      for (const col of gridCols(view(rel)).filter((c) => c !== 'Khóa chính')) {
        expect(p, `${rel} ${col}`).toContain(`label: '${col}'`);
      }
    }
  });

  it('StorageIOMode: Form nhãn/required/placeholder/option + Index khớp phuong-thuc-nhap-xuat', () => {
    const form = view(`${AREAS}/SysMedicineStorageIOMode/Form.cshtml`);
    expect(formLabels(form)).toEqual([
      'Tên',
      'Mã',
      'Cờ xuất/nhập kho',
      'Thứ tự',
      'Trạng thái',
    ]);
    expect(form).toMatch(
      /id="crkfsmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="crkfsCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toContain('DropDownList("crkbz"');
    expect(form).toContain('"==Vui lòng chọn=="');
    expect(form).toMatch(/id="px"[^>]*class="form-control" placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    const index = view(`${AREAS}/SysMedicineStorageIOMode/Index.cshtml`);
    expect(index).toContain('placeholder="Tên/Mã"');
    expect(index).toContain('cellvalue == "0" ? "Nhập kho" : "Xuất kho"');
    const p = page('phuong-thuc-nhap-xuat');
    expect(p).toContain(
      "name: 'crkfsmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'crkfsCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("{ value: '', label: '==Vui lòng chọn==' }");
    expect(p).toContain("{ value: '0', label: 'Nhập kho' }");
    expect(p).toContain("{ value: '1', label: 'Xuất kho' }");
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã'");
    for (const col of gridCols(index).filter((c) => c !== 'Khóa chính')) {
      expect(p, col).toContain(`label: '${col}'`);
    }
  });

  it('Unit: Form nhãn/required/placeholder + Index hai bản khớp don-vi-thuoc', () => {
    const form = view(`${AREAS}/SysMedicineUnit/Form.cshtml`);
    expect(formLabels(form)).toEqual(['Tên', 'Mã', 'Thứ tự', 'Trạng thái']);
    expect(form).toMatch(
      /id="ypdwmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="ypdwCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/id="px"[^>]*class="form-control" placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    const p = page('don-vi-thuoc');
    expect(p).toContain(
      "name: 'ypdwmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'ypdwCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã'");
    for (const rel of [
      `${AREAS}/SysMedicineUnit/Index.cshtml`,
      'Views/SysMedicineUnit/Index.cshtml',
    ]) {
      const index = view(rel);
      expect(index, rel).toContain('placeholder="Tên/Mã"');
      for (const col of gridCols(index).filter((c) => c !== 'Khóa chính')) {
        expect(p, `${rel} ${col}`).toContain(`label: '${col}'`);
      }
    }
  });

  it('Usage: Form không placeholder gốc + option yplx + Index hai bản khớp cach-dung-thuoc', () => {
    const form = view(`${AREAS}/SysMedicineUsage/Form.cshtml`);
    expect(formLabels(form)).toEqual([
      'Tên',
      'Mã',
      'Mã đầu chữ',
      'Loại thuốc',
      'Hiệu lực',
    ]);
    // Form gốc không thuộc tính placeholder nào — Next placeholder rỗng.
    expect(form).not.toContain('placeholder=');
    for (const id of ['yfmc', 'yfCode', 'py']) {
      expect(form).toMatch(new RegExp(`class="form-control required" id="${id}"`));
    }
    expect(form).toContain('<option value="">==Vui lòng chọn==</option>');
    expect(form).toContain('<option value="1">Thuốc Tây</option>');
    expect(form).toContain('<option value="2">Thuốc Đông y</option>');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    const p = page('cach-dung-thuoc');
    expect(p).toContain(
      "name: 'yfCode', label: 'Mã cách dùng', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'yfmc', label: 'Tên cách dùng', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'py', label: 'Mã đầu chữ', required: true, placeholder: ''",
    );
    expect(p).toContain("{ value: '', label: '==Vui lòng chọn==' }");
    expect(p).toContain("{ value: '1', label: 'Thuốc Tây' }");
    expect(p).toContain("{ value: '2', label: 'Thuốc Đông y' }");
    // Views Index keyword Mã/Tên + nhãn Mã/Tên cách dùng (Areas Tên/Mã,
    // cột py "Pinyin" — residual); cột Views có đủ trong fields[].
    const viewsIndex = view('Views/SysMedicineUsage/Index.cshtml');
    expect(viewsIndex).toContain('placeholder="Mã/Tên"');
    expect(p).toContain("keywordPlaceholder: 'Mã/Tên'");
    for (const col of gridCols(viewsIndex).filter((c) => c !== 'yfId')) {
      expect(p, col).toContain(`label: '${col}'`);
    }
    const areasIndex = view(`${AREAS}/SysMedicineUsage/Index.cshtml`);
    expect(areasIndex).toContain('placeholder="Tên/Mã"');
    expect(areasIndex).toContain('label: "Pinyin", name: "py"');
  });

  it('residual mirror/thứ tự ghi trong matrix, không tự promote', () => {
    for (const s of [
      'một fields[]',
      'Pinyin',
      'không tự promote',
      'GetNewFieldUniqueValue',
    ]) {
      expect(matrix, s).toContain(s);
    }
  });
});
