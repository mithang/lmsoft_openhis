import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2567 review90 slice1 (X-02): đối chiếu field/label/placeholder/
 * validation từng view họ Duty + Module (tiếp Staff dot-2560,
 * Department/Organize dot-2563, Role/User dot-2565). 7 view gốc:
 * Duty Index + Areas/Sys Duty Index/Form, Module
 * Index/Form/Details/Organizes. Đích Next: /to-chuc/chuc-vu +
 * /to-chuc/menu. Quét .cshtml thật + source Next.
 *
 * Lệch thật sửa ở dot này: Duty Name/Code thiếu placeholder (mặc
 * định BaseCrudClient trùng nhãn) thay vì "Vui lòng nhập tên/mã"
 * (Areas/Sys Duty/Form), Description/px placeholder trùng nhãn thay
 * vì rỗng như gốc; Module Name thiếu "Vui lòng nhập tên", EnName/
 * UrlAddress/Icon/Description placeholder trùng nhãn thay vì rỗng
 * như gốc, px thiếu "Vui lòng nhập thứ tự", zt nhãn "Trạng thái"
 * lệch gốc "Hiệu lực" (Index/Form/Details), Description nhãn
 * "Mô tả" lệch gốc "Giới thiệu" (Index/Form/Details).
 * Senior tự approve: placeholder/keyword là gợi ý nguyên văn gốc,
 * không trùng nhãn (pattern form admin HIS hiện đại, tiền lệ
 * dot-2560/2563/2565); nhãn rõ nghĩa đã khóa cũ ("Tên menu",
 * "Menu cha", "Địa chỉ URL", "Đích mở" khóa dot-1579) giữ;
 * required fail-closed giữ nguyên.
 * Residual ghi docs/views-matrix.md mục Duty/Module: thứ tự cột
 * Module gộp một fields[] (zt đầu + EnName trước Name ở gốc);
 * Target formatter lưới gốc có subpage/toplocation nhưng Form gốc
 * chỉ 4 option như Next; Organizes DEAD-AT-ORIGIN + Details Module
 * Details-superset/56 không tự promote.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const dutyPage = src('src/app/to-chuc/chuc-vu/page.tsx');
const menuPage = src('src/app/to-chuc/menu/page.tsx');
const matrix = src('docs/views-matrix.md');

const VIEWS = [
  'Views/Duty/Index.cshtml',
  'Areas/Sys/Views/Duty/Index.cshtml',
  'Areas/Sys/Views/Duty/Form.cshtml',
  'Views/Module/Index.cshtml',
  'Views/Module/Form.cshtml',
  'Views/Module/Details.cshtml',
  'Views/Module/Organizes.cshtml',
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

describe('dot2567 X-02 họ Duty/Module views fields', () => {
  it('7 view gốc tồn tại và matrix có mục X-02 họ Duty/Module', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain('## X-02 họ Duty/Module (review90, dot-2567)');
    for (const v of VIEWS) {
      expect(matrix, v).toContain(v.replace('Views/', ''));
    }
  });

  it('Duty Form: nhãn/required/placeholder gốc khớp config chuc-vu', () => {
    const form = view('Areas/Sys/Views/Duty/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tên',
      'Mã',
      'Mô tả',
      'Thứ tự',
      'Trạng thái',
    ]);
    expect(form).toContain('placeholder="Vui lòng nhập tên"');
    expect(form).toContain('placeholder="Vui lòng nhập mã"');
    expect(form).toMatch(/id="Description"[^>]*placeholder=""/);
    expect(form).toMatch(/id="px"[^>]*placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    expect(dutyPage).toContain(
      "name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(dutyPage).toContain(
      "name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(dutyPage).toContain(
      "name: 'Description', label: 'Mô tả', placeholder: ''",
    );
    expect(dutyPage).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(dutyPage).toContain("name: 'zt', label: 'Hiệu lực'");
  });

  it('Duty Index (cả hai bản): keyword + cột gốc có trong fields[]', () => {
    for (const rel of ['Views/Duty/Index.cshtml', 'Areas/Sys/Views/Duty/Index.cshtml']) {
      const index = view(rel);
      expect(index, rel).toContain('placeholder="Tên/Mã"');
      const cols = [...index.matchAll(/label: ['"]([^'"]+)['"]/g)].map((m) => m[1]);
      for (const col of cols.filter((c) => c !== 'Khóa chính')) {
        expect(dutyPage, `${rel} ${col}`).toContain(`label: '${col}'`);
      }
    }
    expect(dutyPage).toContain("keywordPlaceholder: 'Tên/Mã'");
  });

  it('Module Form: nhãn/required/placeholder gốc khớp config menu', () => {
    const form = view('Views/Module/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Cấp trên',
      'Tên',
      'Menu tiếng Anh',
      'Kết nối',
      'Mục tiêu',
      'Biểu tượng',
      'Thứ tự',
      'Tùy chọn',
      'Giới thiệu',
    ]);
    expect(form).toContain('placeholder="Vui lòng nhập tên"');
    expect(form).toMatch(/id="EnName"[^>]*placeholder=""/);
    expect(form).toContain('placeholder="Vui lòng nhập thứ tự"');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    expect(form).toMatch(/id="Name"[^>]*class="form-control required"/);
    expect(form).toMatch(/id="Target"[^>]*class="form-control required"/);
    expect(menuPage).toContain(
      "name: 'Name', label: 'Tên menu' , required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(menuPage).toContain(
      "name: 'EnName', label: 'Tên tiếng Anh', placeholder: ''",
    );
    expect(menuPage).toContain(
      "name: 'UrlAddress', label: 'Địa chỉ URL', placeholder: ''",
    );
    expect(menuPage).toContain(
      "name: 'Icon', label: 'Biểu tượng', placeholder: ''",
    );
    expect(menuPage).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự'",
    );
    expect(menuPage).toContain(
      "name: 'Description', label: 'Giới thiệu', type: 'textarea', placeholder: ''",
    );
    expect(menuPage).toContain("name: 'zt', label: 'Hiệu lực'");
    expect(menuPage).not.toContain("name: 'zt', label: 'Trạng thái'");
  });

  it('Module Index: keyword + cột gốc (trừ nhãn rõ nghĩa khóa cũ)', () => {
    const index = view('Views/Module/Index.cshtml');
    expect(index).toContain('placeholder="Tên"');
    expect(menuPage).toContain("keywordPlaceholder: 'Tên'");
    const cols = [...index.matchAll(/label: ['"]([^'"]+)['"]/g)].map((m) => m[1]);
    expect(cols).toEqual([
      'Khóa chính',
      'Hiệu lực',
      'Tên tiếng Anh',
      'Tên',
      'Biểu tượng',
      'Kết nối',
      'Mục tiêu',
      'Chỉ cơ sở hiện tại không',
      'Giới thiệu',
      'Thứ tự',
      'Người tạo',
      'Thời gian tạo',
      'Sửa cuối',
      'Thời gian sửa cuối',
    ]);
    // Nhãn rõ nghĩa/khóa cũ giữ residual: Tên->Tên menu,
    // Kết nối->Địa chỉ URL, Mục tiêu->Đích mở (dot-1579).
    for (const col of cols.filter(
      (c) => !['Khóa chính', 'Tên', 'Kết nối', 'Mục tiêu'].includes(c),
    )) {
      expect(menuPage, col).toContain(`label: '${col}'`);
    }
    // Formatter lưới gốc có subpage/toplocation, Form gốc chỉ 4 option.
    expect(index).toContain('subpage');
    expect(view('Views/Module/Form.cshtml')).not.toContain('subpage');
  });

  it('residual + không tự promote Details/56/dead ghi trong matrix', () => {
    for (const s of [
      'một fields[]',
      'subpage/toplocation',
      'Module/Organizes DEAD-AT-ORIGIN giữ nguyên',
      'Details Module Details-superset/56 giữ nguyên',
      'Đích mở',
    ]) {
      expect(matrix, s).toContain(s);
    }
  });
});
