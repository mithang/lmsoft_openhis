import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2563 review88 slice3 (X-02): đối chiếu field/label/validation/
 * thứ tự từng view họ Department + Organize (tiếp họ Staff dot-2560).
 * 11 view gốc: Department Index/Form/Details/WardInfo, Organize
 * Index/Form/Details và mirror Areas/Sys Organize
 * Index/Form/Details/Applications (Applications mồ côi ở gốc,
 * DEAD-AT-ORIGIN trong views-matrix, không bịa đích). Đích Next:
 * /to-chuc/khoa-phong và /to-chuc. Quét .cshtml thật + config page,
 * không chép số từ matrix.
 *
 * Lệch thật sửa ở dot này: placeholder Form trùng nhãn (mặc định
 * BaseCrudClient placeholder = label) thay vì nguyên văn gốc —
 * Department Name/Code "Vui lòng nhập tên/mã", py/px rỗng;
 * Organize Name/Code "Vui lòng nhập tên/mã" (mirror Sys Form gốc;
 * Views Form để rỗng), WeChat/Address nguyên văn gốc,
 * ShortName/TelePhone/Fax rỗng. Senior tự approve: placeholder là
 * gợi ý nhập, không trùng nhãn (pattern form admin HIS hiện đại,
 * tiền lệ họ Staff dot-2560); nhãn rõ nghĩa đã khóa test cũ
 * (Tên khoa/phòng, Cơ sở cha…) giữ nguyên; required fail-closed giữ.
 * Residual ghi trong docs/views-matrix.md mục Department/Organize:
 * OrganizeId khoa ép org phiên; thứ tự cột lưới gộp một fields[]
 * cho cả form+lưới nên lệch thứ tự Index gốc; nhãn gjksmc/ybxzqh/
 * Description lệch gốc do khóa chuỗi cũ; placeholder field bị khóa
 * chuỗi nguyên văn cũ (ybksbm/gjjgdm/ybxzqhCode/ybxzqhName/Email/
 * Description/px tổ chức); Details Organize + Applications không
 * tự promote (Details-superset/56/dead chờ parent/user ký).
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const deptPage = readFileSync(
  join(appRoot, 'src/app/to-chuc/khoa-phong/page.tsx'),
  'utf8',
);
const orgPage = readFileSync(
  join(appRoot, 'src/app/to-chuc/page.tsx'),
  'utf8',
);
const deptWard = readFileSync(
  join(appRoot, 'src/app/to-chuc/khoa-phong/DeptWardClient.tsx'),
  'utf8',
);
const matrix = readFileSync(join(appRoot, 'docs/views-matrix.md'), 'utf8');

const VIEWS = [
  'Views/Department/Index.cshtml',
  'Views/Department/Form.cshtml',
  'Views/Department/Details.cshtml',
  'Views/Department/WardInfo.cshtml',
  'Views/Organize/Index.cshtml',
  'Views/Organize/Form.cshtml',
  'Views/Organize/Details.cshtml',
  'Areas/Sys/Views/Organize/Index.cshtml',
  'Areas/Sys/Views/Organize/Form.cshtml',
  'Areas/Sys/Views/Organize/Details.cshtml',
  'Areas/Sys/Views/Organize/Applications.cshtml',
];

/** Nhãn formTitle gốc theo thứ tự (bỏ dấu * required, ':'). */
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

/** Tên field config Next theo thứ tự khai báo trong fields[]. */
function fieldNames(page: string): string[] {
  const start = page.indexOf('fields: [');
  const end = page.indexOf('], formAction', start);
  return [...page.slice(start, end).matchAll(/name: '([A-Za-z]+)'/g)].map(
    (m) => m[1],
  );
}

describe('dot-2563 X-02 họ Department/Organize 11 view field/label/validation', () => {
  it('đủ 11 view gốc và matrix có mục đối chiếu Department/Organize', () => {
    for (const rel of VIEWS) expect(view(rel).length, rel).toBeGreaterThan(0);
    expect(matrix).toContain(
      '## X-02 họ Department/Organize (review88, dot-2563)',
    );
    for (const rel of VIEWS) {
      expect(matrix, `matrix thiếu ${rel}`).toContain(rel.replace('Views/', ''));
    }
  });

  it('Department Form: nhãn + required + placeholder khớp config Next', () => {
    const form = view('Views/Department/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức',
      'Khoa cấp trên',
      'Tên',
      'Mã',
      'Mã khoa quốc gia',
      'Cờ ngoại trú/nội trú',
      'Mã đầu chữ',
      'Thứ tự',
      'Cờ kỹ thuật y tế',
      'Khoa thực hiện',
      'Khoa chẩn trị',
      'Hiệu lực',
    ]);
    // Required gốc OrganizeId/Name/Code/mzzybz/py (dấu * + class
    // required); Next required đúng Name/Code/py/mzzybz, OrganizeId
    // ép org phiên phía BFF (dot-2442), không field form.
    for (const name of ['OrganizeId', 'Name', 'Code', 'mzzybz', 'py']) {
      expect(form, `gốc ${name} required`).toMatch(
        new RegExp(
          `(?:id="${name}"[^>]*class="form-control required"` +
            `|class="form-control required"[^>]*id="${name}")`,
        ),
      );
    }
    for (const name of ['Name', 'Code', 'py', 'mzzybz']) {
      expect(deptPage, `${name} phải required`).toMatch(
        new RegExp(`name: '${name}'[^}]*required: true`),
      );
    }
    expect(deptPage).not.toContain("name: 'OrganizeId'");
    // mzzybz enum gốc 0 Chung/1 Ngoại trú/2 Nội trú + option rỗng.
    for (const opt of ['Chung', 'Ngoại trú', 'Nội trú']) {
      expect(form).toContain(`>${opt}</option>`);
      expect(deptPage).toContain(`label: '${opt}'`);
    }
    // Placeholder nguyên văn gốc; py/px gốc rỗng.
    for (const ph of ['Vui lòng nhập tên', 'Vui lòng nhập mã']) {
      expect(form).toContain(`placeholder="${ph}"`);
      expect(deptPage, `Next thiếu placeholder ${ph}`).toContain(
        `placeholder: '${ph}'`,
      );
    }
    expect(deptPage).toMatch(/name: 'py'[^}]*placeholder: ''/);
    expect(deptPage).toMatch(/name: 'px'[^}]*placeholder: ''/);
    // Checkbox gốc yjbz/zxks/zlks + zt; Next checkbox/default zt.
    for (const name of ['yjbz', 'zxks', 'zlks']) {
      expect(form).toContain(`id="${name}" name="${name}" type="checkbox"`);
      expect(deptPage).toMatch(
        new RegExp(`name: '${name}'[^}]*type: 'checkbox'`),
      );
    }
    expect(deptPage).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });

  it('Department Index/WardInfo/Details: keyword + cột + wardList + audit', () => {
    const index = view('Views/Department/Index.cshtml');
    expect(index).toContain('placeholder="Tên/Mã"');
    expect(deptPage).toContain("keywordPlaceholder: 'Tên/Mã'");
    // Cột grid gốc (trừ Id hidden) đều có field Next cùng name.
    for (const name of [
      'Name',
      'Code',
      'OrganizeName',
      'mzzybz',
      'gjksmc',
      'ybksbm',
      'UploadYB',
      'RevokeYB',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
      'px',
    ]) {
      expect(index, `grid gốc thiếu ${name}`).toMatch(
        new RegExp(`name: ['"]${name}['"]`),
      );
      expect(deptPage, `Next thiếu field ${name}`).toContain(`name: '${name}'`);
    }
    // WardInfo: cây khu bệnh submit wardList; Next DeptWardClient.
    const ward = view('Views/Department/WardInfo.cshtml');
    expect(ward).toContain('postData["wardList"]');
    expect(ward).toContain('/Department/UpdateDeptWard');
    expect(deptWard).toContain('wardList');
    // Details (A382 PASS): form rút gọn + audit Người tạo/Thời gian
    // tạo, không py/px/ybksbm; Next gộp form Sửa + cột audit lưới.
    const details = view('Views/Department/Details.cshtml');
    expect(formLabels(details)).toContain('Người tạo');
    expect(formLabels(details)).toContain('Thời gian tạo');
    expect(details).not.toContain('id="py"');
    expect(details).not.toContain('id="ybksbm"');
    expect(matrix).toContain('Department/Details');
  });

  it('Organize Form (Views + mirror Sys): nhãn + required + placeholder', () => {
    const form = view('Views/Organize/Form.cshtml');
    const mirror = view('Areas/Sys/Views/Organize/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Cấp trên',
      'Tên',
      'Tên viết tắt',
      'Mã',
      'Mã quốc gia',
      'Phân loại',
      'Mã phân vùng hành chính BHYT',
      'Tên phân vùng hành chính BHYT',
      'Email',
      'Điện thoại',
      'WeChat',
      'Fax',
      'Thứ tự',
      'Tùy chọn',
      'Địa chỉ',
      'Giới thiệu',
    ]);
    // Required gốc class required: ParentId (không dấu *)/Name/Code/
    // CategoryCode/TelePhone/Address; Next required đúng 6 field.
    for (const name of [
      'ParentId',
      'Name',
      'Code',
      'CategoryCode',
      'TelePhone',
      'Address',
    ]) {
      expect(form, `gốc ${name} required`).toMatch(
        new RegExp(`id="${name}"[^>]*class="form-control required"`),
      );
      expect(orgPage, `${name} phải required`).toMatch(
        new RegExp(`name: '${name}'[^}]*required: true`),
      );
    }
    // Mirror Sys: ParentId hidden, không gjjgdm/ybxzqh; placeholder
    // Name/Code nguyên văn — Next lấy placeholder mirror (gợi ý nhập).
    expect(mirror).toContain('type="hidden" id="ParentId"');
    expect(mirror).not.toContain('id="gjjgdm"');
    expect(mirror).not.toContain('id="ybxzqhCode"');
    for (const ph of [
      'Vui lòng nhập tên',
      'Vui lòng nhập mã',
      'Vui lòng nhập số WeChat chính thức',
      'Vui lòng nhập địa chỉ',
    ]) {
      expect(form + mirror).toContain(`placeholder="${ph}"`);
      expect(orgPage, `Next thiếu placeholder ${ph}`).toContain(
        `placeholder: '${ph}'`,
      );
    }
    // ShortName/TelePhone/Fax gốc placeholder rỗng.
    for (const name of ['ShortName', 'TelePhone', 'Fax']) {
      expect(orgPage, `${name} placeholder rỗng`).toMatch(
        new RegExp(`name: '${name}'[^}]*placeholder: ''`),
      );
    }
    // zt gốc checked; Next zt mặc định '1' ở BaseCrudClient.
    expect(form).toContain('id="zt" name="zt" type="checkbox" checked="checked"');
    expect(orgPage).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    // Description textarea gốc; CategoryCode dict OrganizeType gốc.
    expect(form).toContain('<textarea id="Description"');
    expect(orgPage).toMatch(/name: 'Description'[^}]*type: 'textarea'/);
    expect(form).toContain('code: "OrganizeType"');
    expect(orgPage).toContain("dictCode: 'OrganizeType'");
  });

  it('Organize Index (Views + mirror Sys): keyword + cột khớp/residual', () => {
    const index = view('Views/Organize/Index.cshtml');
    const mirror = view('Areas/Sys/Views/Organize/Index.cshtml');
    expect(index).toContain('placeholder="Tên/Mã"');
    expect(mirror).toContain('placeholder="Tên/Mã"');
    expect(orgPage).toContain("keywordPlaceholder: 'Tên/Mã'");
    // Cột grid Views gốc (trừ Id hidden) đều có field Next cùng name;
    // mirror Sys là tập con (không gjjgdm/AllowEdit/ybxzqh/audit code).
    for (const name of [
      'zt',
      'Name',
      'Code',
      'gjjgdm',
      'ShortName',
      'CategoryCode',
      'AllowEdit',
      'TelePhone',
      'ybxzqhName',
      'ybxzqhCode',
      'WeChat',
      'Fax',
      'Email',
      'Address',
      'Description',
      'px',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ]) {
      expect(index, `grid gốc thiếu ${name}`).toMatch(
        new RegExp(`name: ['"]${name}['"]`),
      );
      expect(orgPage, `Next thiếu field ${name}`).toContain(`name: '${name}'`);
    }
    expect(mirror).not.toContain("name: 'gjjgdm'");
    expect(mirror).toContain("sortname: 'CreateTime desc'");
    // AllowEdit gốc chặn Sửa khi toggle-off; Next editGateAllowEdit.
    expect(index).toContain("AllowEdit.indexOf('fa-toggle-off')");
    expect(orgPage).toContain('editGateAllowEdit: true');
  });

  it('Organize Details/Applications: audit ghi residual, không promote', () => {
    const details = view('Views/Organize/Details.cshtml');
    const mirror = view('Areas/Sys/Views/Organize/Details.cshtml');
    for (const label of ['Người tạo', 'Thời gian tạo', 'Người sửa', 'Thời gian sửa']) {
      expect(formLabels(details)).toContain(label);
      expect(formLabels(mirror)).toContain(label);
    }
    // Details không gjjgdm/ybxzqh (rút gọn hơn Form); Next gộp form
    // Sửa + cột audit, Details-superset giữ nguyên chờ ký.
    expect(details).not.toContain('id="gjjgdm"');
    expect(details).not.toContain('id="ybxzqhCode"');
    expect(matrix).toContain('Details-superset');
    // Applications mồ côi: cây ứng dụng, không submit/action riêng.
    const apps = view('Areas/Sys/Views/Organize/Applications.cshtml');
    expect(apps).toContain('/Application/GetApplicationList');
    expect(apps).not.toContain('submitForm');
    expect(matrix).toContain('Applications.cshtml');
    expect(matrix).toContain('DEAD-AT-ORIGIN');
  });

  it('thứ tự field Next khóa + residual thứ tự/nhãn ghi trong matrix', () => {
    expect(fieldNames(deptPage)).toEqual([
      'Name',
      'Code',
      'ybksbm',
      'py',
      'ParentId',
      'px',
      'mzzybz',
      'OrganizeName',
      'gjksmc',
      'yjbz',
      'zxks',
      'zlks',
      'UploadYB',
      'RevokeYB',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ]);
    expect(fieldNames(orgPage)).toEqual([
      'ParentId',
      'Name',
      'ShortName',
      'Code',
      'gjjgdm',
      'CategoryCode',
      'AllowEdit',
      'ybxzqhCode',
      'ybxzqhName',
      'Email',
      'TelePhone',
      'Fax',
      'WeChat',
      'Address',
      'Description',
      'px',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ]);
    for (const residual of [
      'gjksmc',
      'ybxzqhCode/ybxzqhName',
      'một fields[]',
      'khóa chuỗi nguyên văn cũ',
    ]) {
      expect(matrix, `matrix thiếu residual ${residual}`).toContain(residual);
    }
  });
});
