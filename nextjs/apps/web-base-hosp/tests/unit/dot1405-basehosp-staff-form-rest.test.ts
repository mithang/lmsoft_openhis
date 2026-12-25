import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1405 (BaseHosp nhan-vien, xếp chồng dot-1383 d0aaa4487): residual
// dot-1383 — field form gốc Staff/Form.cshtml còn thiếu trong FE.
// Đối chiếu 3 chiều:
// (1) Form gốc: zjlx select required* 'Loại giấy tờ'
//     DropDownList EnumZjlx (chỉ Sfz=1 'CMND/CCCD', wizard chặn zjlx != 1),
//     zjh text 'Số giấy tờ', HeadIcon text 'Ảnh đại diện', Birthday
//     WdatePicker 'Ngày sinh', WeChat text, MsEmail text 'BIEmail',
//     yszydm text 'Mã chứng chỉ hành nghề bác sĩ' — 6 field sau không
//     required. Grid gốc Staff/Index.cshtml KHÔNG hiện cả 7 cột này
//     (zjh/Birthday/yszydm nhạy cảm) -> hideInTable, chỉ ở form.
// (2) Entity/submit: SysStaffEntity có cả 7 (zjlx/zjh/HeadIcon/WeChat/
//     MsEmail/yszydm string, Birthday DateTime?); Staff_SubmitForm
//     Ent<SysStaffEntity>(r, old) overlay, Staff_GetFormJson =
//     FindEntity(key) trả entity đầy đủ -> preload thật. Payload rỗng bị
//     bỏ (if (v !== '')) nên không ghi đè trống; đổi lại không xóa trắng
//     được qua FE (giới hạn chung, giữ nguyên cơ chế).
// (3) Birthday preload ISO đầy đủ -> dateInputValue cắt yyyy-MM-dd cho
//     input date; submit yyyy-MM-dd khớp ViDateTimeJsonConverter backend.
// KHÔNG thêm (residual, cần quyết định/cơ chế riêng): OrganizeId
// (ForceIdentity ép OrganizeId từ session, field sửa được là giả), mbqx
// 'Quyền mẫu' EnumTcfw (phạm vi quyền mẫu, CIS DoctorsAdvice đọc),
// asLoginUser (tạo tài khoản đăng nhập khi tạo mới, gốc checked),
// dzqmUpload (upload chữ ký, backend Staff_FileUpLoad Blocked),
// dutyList (tree vị trí bước 2; vắng mặt UpdateStaffDuty no-op giữ
// nguyên vị trí cũ), ManagerCode/audit (không có trong form gốc).
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import {
  dateInputValue,
  formFields,
  tableFields,
  type BaseField,
} from '@/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const src = readFileSync(join(appDir, 'app/to-chuc/nhan-vien/page.tsx'), 'utf8');
const crudSrc = readFileSync(join(appDir, 'components/BaseCrudClient.tsx'), 'utf8');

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
  type?: string;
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
      type: chunk.match(/type: '([^']+)'/)?.[1],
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
  type: f.type as BaseField['type'],
  hideInTable: f.hideInTable || undefined,
  hideInForm: f.hideInForm || undefined,
  required: f.required || undefined,
}));

const ADDED: Array<[string, string, string | undefined, boolean]> = [
  // name, label gốc, type, required
  ['zjlx', 'Loại giấy tờ', 'select', true],
  ['zjh', 'Số giấy tờ', undefined, false],
  ['HeadIcon', 'Ảnh đại diện', undefined, false],
  ['Birthday', 'Ngày sinh', 'date', false],
  ['WeChat', 'WeChat', undefined, false],
  ['MsEmail', 'BIEmail', 'email', false],
  ['yszydm', 'Mã chứng chỉ hành nghề bác sĩ', undefined, false],
];

describe('dot-1405 nhan-vien field form gốc còn thiếu', () => {
  it('7 field đúng nhãn/kiểu/required gốc, hideInTable, đúng 1 lần', () => {
    for (const [name, label, type, required] of ADDED) {
      const matches = fields.filter((f) => f.name === name);
      expect(matches, `${name} phải khai đúng 1 lần`).toHaveLength(1);
      expect(
        [matches[0].label, matches[0].type, matches[0].hideInTable, matches[0].hideInForm, matches[0].required],
        name,
      ).toEqual([label, type, true, false, required]);
    }
    // zjlx: EnumZjlx chỉ Sfz=1 'CMND/CCCD' + option rỗng gốc.
    expect(src).toContain(
      "options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'CMND/CCCD' }]",
    );
  });

  it('vào form/payload, không lộ cột bảng; thứ tự form/bảng khóa', () => {
    const formNames = formFields(asBaseFields).map((f) => f.name);
    const tableNames = tableFields(asBaseFields).map((f) => f.name);
    for (const [name] of ADDED) {
      expect(formNames, `${name} phải vào form/payload`).toContain(name);
      expect(tableNames, `${name} không hiện cột (grid gốc không có)`).not.toContain(name);
    }
    expect(formNames).toEqual([
      'gh', 'Name', 'py', 'DepartmentCode', 'zc', 'kflb', 'zjlx', 'zjh',
      'HeadIcon', 'MobilePhone', 'Birthday', 'WeChat', 'Email', 'gjybdm',
      'MsEmail', 'yszydm', 'Description', 'mbqx', 'px', 'asLoginUser',
      'Gender', 'zt',
    ]);
    // Bảng như dot-1383 (7 field mới đều hideInTable) + dot-2632
    // thêm 4 cột audit hideInForm cuối bảng (khóa ở dot2632 test).
    expect(tableNames).toEqual([
      'gh', 'Name', 'py', 'DepartmentCode', 'DepartmentName', 'OrganizeName',
      'staffNames', 'zc', 'kflb', 'MobilePhone', 'Email', 'Description',
      'px', 'Gender', 'zt', 'CreatorCode', 'CreateTime',
      'LastModifierCode', 'LastModifyTime',
    ]);
    expect(src).toContain("formAction: 'Staff_GetFormJson'");
    expect(src).toContain("submitAction: 'Staff_SubmitForm'");
  });

  it('không thêm field residual nhạy cảm/cần quyết định', () => {
    const names = fields.map((f) => f.name);
    // dot-1462 đã mở mbqx/asLoginUser (field) + dutyList (staffDutyList,
    // không phải field) — khóa chi tiết ở dot1462 test. Còn cấm ở đây:
    for (const excluded of [
      'OrganizeId',
      'dzqmUpload',
      'dutyList',
      'ManagerCode',
      'TopOrganizeId',
    ]) {
      expect(names, `${excluded} không được khai thành field`).not.toContain(excluded);
    }
  });

  it('dateInputValue: cắt ISO preload cho input date, không đoán định dạng khác', () => {
    expect(dateInputValue('1990-01-02T00:00:00')).toBe('1990-01-02');
    expect(dateInputValue('1990-01-02')).toBe('1990-01-02');
    // dot-2539: dd/MM/yyyy gốc chuẩn hóa yyyy-MM-dd (trước giữ nguyên
    // vào input date hiện trống nhưng submit gửi chuỗi mơ hồ).
    expect(dateInputValue('02/01/1990')).toBe('1990-01-02');
    expect(dateInputValue(null)).toBe('');
    expect(dateInputValue(undefined)).toBe('');
    // Preload sửa áp helper cho field date; payload rỗng vẫn bị bỏ.
    expect(crudSrc).toContain('dateInputValue(v)');
    expect(crudSrc).toContain('const submitted = fieldSubmitValue(f, v);'); // dot-1994: rong bo qua fieldSubmitValue
    expect(crudSrc).toContain('if (submitted.include && !f.submitExclude) {');
  });
});
