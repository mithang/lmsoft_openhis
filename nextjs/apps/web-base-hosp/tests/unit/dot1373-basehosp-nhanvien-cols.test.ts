import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1373 (BaseHosp nhan-vien, FE-only) xếp chồng dot-1364: cột VO từ stored
// proc wj_xtrycx còn thiếu sau dot-1351. Bằng chứng 3 chiều tĩnh:
// (1) list Staff_GetGridJson -> SysStaffDmnService.GetPaginationList exec
//     wj_xtrycx -> FindList<SysStaffVO>; VO có DepartmentName/OrganizeName/
//     staffNames (SysStaffVO.cs:17-20), API trả rows VO nguyên vẹn không
//     projection cắt field (BaseController.UserStaff.cs:298-307).
// (2) grid gốc Staff/Index.cshtml:117-119 hiện đúng 3 cột này (Vị trí nhân
//     viên/Tên cơ sở/Tên khoa) từ cùng GetPaginationList; export gốc + API
//     (StaffController.cs:131-133, BaseController.UserStaff.cs:559-561) đọc
//     cả 3 từ list proc. staffNames không có consumer nào khác ngoài
//     proc-fed list/export/grid. Định nghĩa proc không có trong repo nên
//     giá trị live chờ parent screenshot; nếu proc không trả thì cột trống
//     đúng như grid gốc, không rủi ro payload.
// (3) submit Staff_SubmitForm Ent<SysStaffEntity> — entity không có 3 field
//     -> hideInForm: true, không required, form/payload không đổi.
// KHÔNG thêm: staffName (VO nhưng grid/export không hiện, 0 consumer);
// gjybdm/zc/kflb/Description (entity + form gốc, submit đọc — thêm field
// form đổi payload, zc cần từ điển DoctorTitle).
// dot-2632 (review111 X-23): CreatorCode/CreateTime/LastModifierCode/
// LastModifyTime nay ĐÃ thêm hideInForm — lưới Staff/Index gốc đủ 4 cột
// audit và tiền lệ FE BaseHosp đã có ở 40 page khác; khóa ở dot2632 test.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { formFields, tableFields, type BaseField } from '@/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src/app');
const src = readFileSync(join(appDir, 'to-chuc/nhan-vien/page.tsx'), 'utf8');

function fieldsSegment(s: string): string {
  const start = s.indexOf('fields: [');
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  let quote = '';
  for (let i = start + 'fields: '.length; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      if (c === quote && s[i - 1] !== '\\') quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  throw new Error('fields segment không đóng ngoặc');
}

interface ParsedField {
  name: string;
  label: string;
  hideInTable: boolean;
  hideInForm: boolean;
  required: boolean;
}

function parseFields(s: string): ParsedField[] {
  const seg = fieldsSegment(s);
  const starts = [...seg.matchAll(/\{ name: '([^']+)', label: '([^']+)'/g)];
  return starts.map((m, i) => {
    const chunk = seg.slice(m.index, starts[i + 1]?.index ?? seg.length);
    return {
      name: m[1],
      label: m[2],
      hideInTable: /hideInTable: true/.test(chunk),
      hideInForm: /hideInForm: true/.test(chunk),
      required: /required: true/.test(chunk),
    };
  });
}

const fields = parseFields(src);
const asBaseFields: BaseField[] = fields.map((f) => ({
  name: f.name,
  label: f.label,
  hideInTable: f.hideInTable || undefined,
  hideInForm: f.hideInForm || undefined,
  required: f.required || undefined,
}));

const ADDED: Array<[string, string]> = [
  ['DepartmentName', 'Tên khoa'],
  ['OrganizeName', 'Tên cơ sở'],
  ['staffNames', 'Vị trí nhân viên'],
];

describe('dot-1373 nhan-vien cột stored-proc VO hideInForm', () => {
  it('3 cột thêm đúng tuple nhãn grid gốc, hiện bảng, vắng form/payload', () => {
    for (const [name, label] of ADDED) {
      const matches = fields.filter((f) => f.name === name);
      expect(matches, `${name} phải khai đúng 1 lần`).toHaveLength(1);
      expect(
        [matches[0].name, matches[0].label, matches[0].hideInTable, matches[0].hideInForm, matches[0].required],
        name,
      ).toEqual([name, label, false, true, false]);
    }
    const tableNames = tableFields(asBaseFields).map((f) => f.name);
    const formNames = formFields(asBaseFields).map((f) => f.name);
    for (const [name] of ADDED) {
      expect(tableNames, `${name} phải hiện cột`).toContain(name);
      expect(formNames, `${name} không vào form/payload`).not.toContain(name);
    }
  });

  it('thứ tự cột + form (dot-1383 thêm zc/kflb/gjybdm/Description, khóa chi tiết ở dot1383 test)', () => {
    expect(fields.map((f) => f.name)).toEqual([
      'gh',
      'Name',
      'py',
      'DepartmentCode',
      'DepartmentName',
      'OrganizeName',
      'staffNames',
      'zc',
      'kflb',
      // dot-1405 thêm 7 field form gốc còn thiếu (hideInTable, khóa ở dot1405 test)
      'zjlx',
      'zjh',
      'HeadIcon',
      'MobilePhone',
      'Birthday',
      'WeChat',
      'Email',
      'gjybdm',
      'MsEmail',
      'yszydm',
      'Description',
      // dot-1462 thêm mbqx/asLoginUser (hideInTable, khóa ở dot1462 test);
      // bổ sung scope dot-1470 theo verify dot-1462 CONDITIONAL.
      'mbqx',
      'px',
      'asLoginUser',
      'Gender',
      'zt',
      // dot-2632 thêm 4 cột audit hideInForm (khóa ở dot2632 test)
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ]);
    expect(formFields(asBaseFields).map((f) => f.name)).toEqual([
      'gh',
      'Name',
      'py',
      'DepartmentCode',
      'zc',
      'kflb',
      // dot-1405 thêm 7 field form gốc còn thiếu (hideInTable, khóa ở dot1405 test)
      'zjlx',
      'zjh',
      'HeadIcon',
      'MobilePhone',
      'Birthday',
      'WeChat',
      'Email',
      'gjybdm',
      'MsEmail',
      'yszydm',
      'Description',
      // dot-1462 thêm mbqx/asLoginUser (hideInTable, khóa ở dot1462 test);
      // bổ sung scope dot-1470 theo verify dot-1462 CONDITIONAL.
      'mbqx',
      'px',
      'asLoginUser',
      'Gender',
      'zt',
    ]);
  });

  it('không lộ cột chưa chắc/nhạy cảm/kỹ thuật, không hideInForm+required', () => {
    const names = fields.map((f) => f.name);
    // gjybdm/zc/kflb/Description: dot-1383 đã thêm form-parity (khóa ở
    // dot1383 test, gjybdm hideInTable) nên không còn trong danh sách vắng.
    for (const excluded of [
      'staffName',
      // CreatorCode/CreateTime/LastModifierCode/LastModifyTime:
      // dot-2632 đã thêm hideInForm (khóa ở dot2632 test)
      // zjh/Birthday: dot-1405 đã thêm form-only hideInTable (khóa ở dot1405 test)
    ]) {
      expect(names, `${excluded} không được khai`).not.toContain(excluded);
    }
    for (const f of fields) {
      expect(f.hideInForm && f.required, f.name).toBe(false);
    }
  });
});
