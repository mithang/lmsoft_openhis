import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2573 review92 slice1 (X-02): đối chiếu field/label/placeholder/
 * validation từng view họ Charge (tiếp Staff dot-2560, Department/
 * Organize dot-2563, Role/User dot-2565, Duty/Module dot-2567,
 * PharmacyDrugStorage dot-2570). 11 view gốc Views/: ChargeCategory
 * Index/Form, SysChargeItem Index/Form/ybbxblForm,
 * SysChargeClassification Index/Form, SysChargeCategoryTypeRelation
 * Index/Form, SysMedicalRecordChargeCategory Index/Form. Đích Next:
 * /thanh-toan/phan-loai-phi, hang-muc-phi, danh-muc-phan-loai-phi,
 * quan-he-phan-loai-phi, phan-loai-phi-benh-an. Quét .cshtml thật +
 * source Next.
 *
 * Lệch thật sửa ở dot này: các trang thiếu placeholder form nên
 * BaseCrudClient mặc định trùng nhãn, trong khi Form gốc có
 * "Vui lòng nhập tên/mã" cho Tên/Mã (ChargeCategory, Classification,
 * MedicalRecord — MedicalRecord đã có sẵn) và placeholder rỗng/không
 * thuộc tính cho Mã đầu chữ/Thứ tự/các ô số/chữ còn lại của
 * SysChargeItem (Tên sfxmmc không thuộc tính placeholder, Mã
 * "Vui lòng nhập mã", còn lại rỗng, Ghi chú textarea không
 * placeholder).
 * Senior tự approve: placeholder/keyword là gợi ý nguyên văn gốc,
 * không trùng nhãn (pattern form admin HIS/EMR hiện đại — Epic/
 * Oracle Health charge master, Bahmni/OpenMRS concept admin: nhãn rõ
 * + gợi ý nhập phân biệt nhãn, required nhất quán; tiền lệ
 * dot-2560/2563/2565/2567/2570); nhãn rõ nghĩa đã khóa cũ giữ
 * nguyên; required fail-closed giữ nguyên; không thêm flow ghi mới.
 * Residual ghi docs/views-matrix.md mục Charge: xnhybdm comment-out/
 * nhóm nông nghiệp display:none ở gốc (không hiện đúng gốc), nhãn lưới
 * lệch nhãn Form (Đồng bộ, Tên loại/Mã nhóm lớn), thứ tự một
 * fields[].
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const page = (slug: string) => src(`src/app/thanh-toan/${slug}/page.tsx`);
const matrix = src('docs/views-matrix.md');

const VIEWS = [
  'Views/ChargeCategory/Index.cshtml',
  'Views/ChargeCategory/Form.cshtml',
  'Views/SysChargeItem/Index.cshtml',
  'Views/SysChargeItem/Form.cshtml',
  'Views/SysChargeItem/ybbxblForm.cshtml',
  'Views/SysChargeClassification/Index.cshtml',
  'Views/SysChargeClassification/Form.cshtml',
  'Views/SysChargeCategoryTypeRelation/Index.cshtml',
  'Views/SysChargeCategoryTypeRelation/Form.cshtml',
  'Views/SysMedicalRecordChargeCategory/Index.cshtml',
  'Views/SysMedicalRecordChargeCategory/Form.cshtml',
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

describe('dot2573 X-02 họ Charge views fields', () => {
  it('11 view gốc tồn tại và matrix có mục X-02 họ Charge', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain('## X-02 họ Charge (review92, dot-2573)');
    for (const v of VIEWS) {
      expect(matrix, v).toContain(v.replace('Views/', ''));
    }
  });

  it('ChargeCategory: Form nhãn/placeholder + Index keyword/cột khớp phan-loai-phi', () => {
    const form = view('Views/ChargeCategory/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức',
      'Tên',
      'Mã',
      'Mã đầu chữ',
      'Loại nhóm lớn',
      'Nhóm lớn cấp trên',
      // Nhãn Form gốc trong snapshot; Next hiển thị nhãn sửa
      // "Nhóm phân loại phí" (slice S3, lệch có chủ đích).
      'Phân loại sở thuộc',
      'Nhóm lớn báo cáo ngoại trú',
      'Nhóm lớn quyết toán ngoại trú',
      'Nhóm lớn báo cáo chung',
      'Cờ ngoại trú/nội trú',
      'Thứ tự',
      'Thuế suất',
      'Trạng thái',
    ]);
    expect(form).toMatch(
      /id="dlmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="dlCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/id="py"[^>]*class="form-control required" placeholder=""/);
    expect(form).toMatch(/id="px"[^>]*class="form-control" placeholder=""/);
    expect(form).toContain('placeholder="Giữ tối đa 4 chữ số thập phân"');
    const index = view('Views/ChargeCategory/Index.cshtml');
    expect(index).toContain('placeholder="Tên"');
    const p = page('phan-loai-phi');
    expect(p).toContain(
      "name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("placeholder: 'Giữ tối đa 4 chữ số thập phân'");
    expect(p).toContain("keywordPlaceholder: 'Tên'");
    for (const col of gridCols(index).filter((c) => c !== 'Khóa chính')) {
      // Slice S3: cột fjmc gốc "Phân loại sở thuộc" hiển thị
      // "Nhóm phân loại phí" ở Next (lệch nhãn có chủ đích).
      const nextCol =
        col === 'Phân loại sở thuộc' ? 'Nhóm phân loại phí' : col;
      expect(p, col).toContain(`label: '${nextCol}'`);
    }
  });

  it('SysChargeItem: Form nhãn/placeholder + Index keyword khớp hang-muc-phi', () => {
    const form = view('Views/SysChargeItem/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức',
      'Tên',
      'Mã',
      'Mã đầu chữ',
      'Cấp phẫu thuật',
      'Tính chất tự trả',
      'Tỷ lệ tự trả',
      'Chiến lược tính giá',
      'Đơn giá',
      'Đơn vị',
      'Số lượng đơn vị tính',
      'Nhóm thu phí lớn',
      'Nhóm thu phí lớn của bệnh án',
      'Khoa thực hiện mặc định',
      'Số đăng ký',
      'Quy cách',
      'Nhà sản xuất',
      'Cờ BHYT',
      'Mã BHYT quốc gia',
      'Mã BHYT tỉnh',
      'Mã BHYT nông thôn mới',
      'Cờ ngoại trú/nội trú',
      'Nhóm thu phí lớn bảo hiểm nông nghiệp',
      'Giá trần BHYT',
      'Tên BHYT quốc gia',
      'Cờ thực hiện',
      'Cờ đặc biệt',
      'Cờ thu phí',
      'Loại đăng ký',
      'Mã giá',
      'Thời lượng (phút)',
      'Thứ tự',
      'Trạng thái',
      'Ghi chú',
    ]);
    // Tên gốc không thuộc tính placeholder; Mã "Vui lòng nhập mã";
    // các ô chữ/số còn lại placeholder rỗng; Ghi chú textarea không
    // placeholder.
    expect(form).toMatch(/id="sfxmmc"[^>]*class="form-control required" \/>/);
    expect(form).toMatch(
      /id="sfxmCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    for (const id of [
      'py',
      'zfbl',
      'dj',
      'dw',
      'dwjls',
      'pzwh',
      'gg',
      'sccj',
      'gjybdm',
      'ybdm',
      'xnhybdm',
      'cxjje',
      'gjybmc',
      'wjdm',
      'duration',
      'px',
    ]) {
      expect(form, id).toMatch(
        new RegExp(`id="${id}"[^>]*placeholder=""`),
      );
    }
    expect(form).toMatch(/<textarea id="bz"[^>]*><\/textarea>/);
    const index = view('Views/SysChargeItem/Index.cshtml');
    expect(index).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
    // Cột lưới gốc lệch nhãn ở Next ghi residual; xnhybdm comment-out
    // ở Form gốc nên không hiện là đúng gốc (dot-1643).
    expect(gridCols(index)).toContain('Đồng bộ');
    expect(gridCols(index)).toContain('Mã BHYT nông thôn mới');
    const p = page('hang-muc-phi');
    expect(p).toContain(
      "name: 'sfxmmc', label: 'Tên', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'sfxmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    for (const frag of [
      "name: 'py', label: 'Mã đầu chữ', required: true, placeholder: ''",
      "name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', placeholder: ''",
      "name: 'dj', label: 'Đơn giá', type: 'number', step: 'any', required: true, placeholder: ''",
      "name: 'dw', label: 'Đơn vị', required: true, placeholder: ''",
      "name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true, placeholder: ''",
      "name: 'gg', label: 'Quy cách', placeholder: ''",
      "name: 'pzwh', label: 'Số đăng ký', hideInTable: true, placeholder: ''",
      "name: 'sccj', label: 'Nhà sản xuất', placeholder: ''",
      "name: 'gjybdm', label: 'Mã BHYT quốc gia', placeholder: ''",
      "name: 'ybdm', label: 'Mã BHYT', placeholder: ''",
      "name: 'gjybmc', label: 'Tên BHYT quốc gia', placeholder: ''",
      "name: 'cxjje', label: 'Số tiền vượt giá trần', type: 'number', step: 'any', placeholder: ''",
      "name: 'wjdm', label: 'Mã giá', hideInTable: true, placeholder: ''",
      "name: 'duration', label: 'Thời lượng (phút)', type: 'number', step: '1', hideInTable: true, placeholder: ''",
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
      "name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true, placeholder: ''",
    ]) {
      expect(p, frag).toContain(frag);
    }
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
  });

  it('SysChargeClassification: Form/Index khớp danh-muc-phan-loai-phi', () => {
    const form = view('Views/SysChargeClassification/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức',
      'Mã phân loại',
      'Tên phân loại',
      'Phân loại cấp trên',
      'Pinyin',
      'Thứ tự',
      'Trạng thái',
    ]);
    expect(form).toMatch(
      /id="flCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(
      /id="flmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(/id="py"[^>]*placeholder=""/);
    expect(form).toMatch(/id="px"[^>]*placeholder=""/);
    const index = view('Views/SysChargeClassification/Index.cshtml');
    expect(index).toContain('placeholder="Tên phân loại/Mã phân loại"');
    const p = page('danh-muc-phan-loai-phi');
    expect(p).toContain(
      "name: 'flCode', label: 'Mã phân loại', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'flmc', label: 'Tên phân loại', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain("name: 'py', label: 'Pinyin', placeholder: ''");
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("keywordPlaceholder: 'Tên phân loại/Mã phân loại'");
    for (const col of gridCols(index).filter((c) => c !== 'Khóa chính')) {
      expect(p, col).toContain(`label: '${col}'`);
    }
  });

  it('SysChargeCategoryTypeRelation: Form/Index khớp quan-he-phan-loai-phi', () => {
    const form = view('Views/SysChargeCategoryTypeRelation/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức',
      'Loại',
      'Nhóm thu phí lớn',
      'Thứ tự',
      'Trạng thái',
    ]);
    expect(form).toMatch(/id="px"[^>]*class="form-control" placeholder=""/);
    const index = view('Views/SysChargeCategoryTypeRelation/Index.cshtml');
    expect(index).toContain('placeholder="Mã loại/Mã nhóm lớn"');
    // Nhãn lưới Tên loại/Mã nhóm lớn lệch nhãn Form — residual.
    expect(gridCols(index)).toContain('Tên loại');
    expect(gridCols(index)).toContain('Mã nhóm lớn');
    const p = page('quan-he-phan-loai-phi');
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("keywordPlaceholder: 'Mã loại/Mã nhóm lớn'");
    expect(p).toContain("name: 'dlmc', label: 'Tên nhóm lớn', hideInForm: true");
  });

  it('SysMedicalRecordChargeCategory: Form/Index khớp phan-loai-phi-benh-an', () => {
    const form = view('Views/SysMedicalRecordChargeCategory/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức',
      'Tên',
      'Mã',
      'Mã đầu chữ',
      'Thứ tự',
      'Trạng thái',
    ]);
    expect(form).toMatch(
      /id="dlmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="dlCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/id="py"[^>]*class="form-control required" placeholder=""/);
    expect(form).toMatch(/id="px"[^>]*class="form-control" placeholder=""/);
    const index = view('Views/SysMedicalRecordChargeCategory/Index.cshtml');
    expect(index).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
    const p = page('phan-loai-phi-benh-an');
    expect(p).toContain(
      "name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'py', label: 'Mã đầu chữ', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    for (const col of gridCols(index).filter((c) => c !== 'Khóa chính')) {
      expect(p, col).toContain(`label: '${col}'`);
    }
  });

  it('residual field/nhãn/thứ tự ghi trong matrix, không tự promote', () => {
    for (const s of [
      'xnhybdm',
      'Đồng bộ',
      'Tên loại',
      'một fields[]',
      'không tự promote',
    ]) {
      expect(matrix, s).toContain(s);
    }
  });
});
