import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1383 (BaseHosp nhan-vien form-parity, xếp chồng dot-1373 f4cdbd181):
// residual dot-1373 — gjybdm/zc/kflb/Description là field form gốc + entity
// SysStaffEntity, submit Staff_SubmitForm Ent<SysStaffEntity>(r, old) đọc.
// Bằng chứng:
// (1) Form gốc Staff/Form.cshtml: kflb select 'Loại phục hồi chức năng'
//     bindSelect ItemsData code RehabTreatmentMethod, zc select 'Chức danh'
//     code DoctorTitle, gjybdm text 'Mã bác sĩ quốc gia', Description
//     textarea 'Ghi chú' — cả 4 không required (không class required/*).
// (2) List trả thật: grid gốc Staff/Index.cshtml hiện gjybdm/zc/kflb/
//     Description từ cùng GetPaginationList (proc wj_xtrycx -> SysStaffVO
//     kế thừa SysStaffEntity); preload sửa qua Staff_GetFormJson =
//     FindEntity(key) trả entity đầy đủ 4 field.
// (3) Không ghi đè trống: BaseCrudClient bỏ field rỗng khỏi entity payload
//     (if (v !== '')) và Ent overlay lên oldEntity — field vắng mặt giữ giá
//     trị cũ. Đổi lại không xóa trắng được 4 field (giới hạn chung hiện có).
// gjybdm nhạy cảm: hideInTable (chỉ form như task giao), zc/kflb/Description
// hiện bảng đúng grid gốc, zc/kflb hiện tên mục từ điển khi tải được.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import {
  dictOptionsFromRows,
  dictSelectOptions,
  formFields,
  tableFields,
  type BaseField,
} from '@/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const src = readFileSync(join(appDir, 'app/to-chuc/nhan-vien/page.tsx'), 'utf8');
const crudSrc = readFileSync(join(appDir, 'components/BaseCrudClient.tsx'), 'utf8');
const actionsSrc = readFileSync(join(appDir, 'lib/base-actions.ts'), 'utf8');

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
  dictCode?: string;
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
      dictCode: chunk.match(/dictCode: '([^']+)'/)?.[1],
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
  dictCode: f.dictCode,
  hideInTable: f.hideInTable || undefined,
  hideInForm: f.hideInForm || undefined,
  required: f.required || undefined,
}));

describe('dot-1383 nhan-vien form-parity zc/kflb/gjybdm/Description', () => {
  it('4 field đúng nhãn/kiểu/từ điển form gốc, không required, đúng 1 lần', () => {
    const expected: Array<[string, string, string | undefined, string | undefined, boolean]> = [
      // name, label, type, dictCode, hideInTable
      ['zc', 'Chức danh', 'select', 'DoctorTitle', false],
      ['kflb', 'Loại phục hồi chức năng', 'select', 'RehabTreatmentMethod', false],
      ['gjybdm', 'Mã bác sĩ quốc gia', undefined, undefined, true],
      ['Description', 'Ghi chú', 'textarea', undefined, false],
    ];
    for (const [name, label, type, dictCode, hideInTable] of expected) {
      const matches = fields.filter((f) => f.name === name);
      expect(matches, `${name} phải khai đúng 1 lần`).toHaveLength(1);
      expect(
        [matches[0].label, matches[0].type, matches[0].dictCode, matches[0].hideInTable, matches[0].hideInForm, matches[0].required],
        name,
      ).toEqual([label, type, dictCode, hideInTable, false, false]);
    }
  });

  it('form/payload có đủ 4 field; bảng ẩn gjybdm nhạy cảm, hiện zc/kflb/Description', () => {
    const formNames = formFields(asBaseFields).map((f) => f.name);
    const tableNames = tableFields(asBaseFields).map((f) => f.name);
    for (const name of ['zc', 'kflb', 'gjybdm', 'Description']) {
      expect(formNames, `${name} phải vào form/payload`).toContain(name);
    }
    expect(tableNames).not.toContain('gjybdm');
    for (const name of ['zc', 'kflb', 'Description']) {
      expect(tableNames, `${name} phải hiện cột như grid gốc`).toContain(name);
    }
    // Thứ tự form đầy đủ sau dot-1383 (payload entity đúng tên field gốc).
    // dot-1405 thêm zjlx/zjh/HeadIcon/Birthday/WeChat/MsEmail/yszydm
    // (hideInTable, khóa chi tiết ở dot1405 test).
    expect(formNames).toEqual([
      'gh', 'Name', 'py', 'DepartmentCode', 'zc', 'kflb', 'zjlx', 'zjh',
      'HeadIcon', 'MobilePhone', 'Birthday', 'WeChat', 'Email', 'gjybdm',
      'MsEmail', 'yszydm', 'Description', 'mbqx', 'px', 'asLoginUser',
      'Gender', 'zt',
    ]);
    // Preload/submit vẫn đúng action gốc.
    expect(src).toContain("formAction: 'Staff_GetFormJson'");
    expect(src).toContain("submitAction: 'Staff_SubmitForm'");
  });

  it('dictCode nạp qua ItemsData_GetSelectJson đã allowlist; payload rỗng bị bỏ (không ghi đè)', () => {
    expect(actionsSrc).toContain("'ItemsData_GetSelectJson': 'rows'");
    expect(crudSrc).toContain("bffGet('ItemsData_GetSelectJson', { code })");
    // Field rỗng không vào entity -> Ent overlay giữ giá trị cũ khi sửa.
    expect(crudSrc).toContain('const submitted = fieldSubmitValue(f, v);'); // dot-1994: rong bo qua fieldSubmitValue
    expect(crudSrc).toContain('if (submitted.include && !f.submitExclude) {');
  });

  it('helper từ điển: chuẩn hóa rows {id,text}, giữ giá trị hiện tại ngoài từ điển', () => {
    expect(
      dictOptionsFromRows([
        { id: 'RTM_OT', text: 'Trị liệu nghề nghiệp' },
        { id: 2, text: 'Số' },
        { id: '', text: 'rỗng' },
        { id: 'X' },
        null,
        'junk',
      ]),
    ).toEqual([
      { value: 'RTM_OT', label: 'Trị liệu nghề nghiệp' },
      { value: '2', label: 'Số' },
    ]);
    expect(dictOptionsFromRows(null)).toEqual([]);
    expect(dictOptionsFromRows({ rows: [] })).toEqual([]);
    const opts = [{ value: 'A', label: 'Mục A' }];
    expect(dictSelectOptions(opts, 'A')).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
      { value: 'A', label: 'Mục A' },
    ]);
    // Giá trị cũ không còn trong từ điển / từ điển lỗi: hiện mã gốc, không che.
    expect(dictSelectOptions(opts, 'OLD')).toContainEqual({ value: 'OLD', label: 'OLD' });
    expect(dictSelectOptions(undefined, 'OLD')).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
      { value: 'OLD', label: 'OLD' },
    ]);
    expect(dictSelectOptions(undefined, '')).toEqual([{ value: '', label: '==Vui lòng chọn==' }]);
  });
});
