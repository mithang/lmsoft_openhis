import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1340 (BaseHosp tier-2 hideInForm, FE-only) theo basehosp-tier2-scan.md
// (W222): field hiển thị tính sẵn (join/VO) không thuộc contract ghi thì
// hideInForm + bỏ required, giữ cột. doi-chieu: kfsfxmName/xtsfxmName ∉
// RehabChargeItemComparisonEntity (submit Ent<Entity> bỏ qua), tên suy từ mã
// qua SQL join list/form. Thuốc: jxmc chỉ ở SysMedicineVO, service
// SubmitMedicine/UpdateEnityProperties chỉ đọc model.jx (grep model.jxmc = 0)
// nên ô tên required cũ chặn lưu oan; jx là mã ghi thật, nhãn đổi thành
// "Mã dạng bào chế" cho hết trùng nhãn với cột tên jxmc. Không tier-2b,
// không backend SysMedicine SELECT.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { formFields, tableFields, type BaseField } from '@/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src/app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');

/** Trích đoạn fields: [...] cân bằng ngoặc (bỏ qua options lồng). */
function fieldsSegment(src: string): string {
  const start = src.indexOf('fields: [');
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  let quote = '';
  for (let i = start + 'fields: '.length; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote && src[i - 1] !== '\\') quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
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

function parseFields(src: string): ParsedField[] {
  const seg = fieldsSegment(src);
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

const tuples = (rel: string) =>
  parseFields(page(rel)).map((f) => [f.name, f.label, f.hideInTable, f.hideInForm, f.required]);

const asBaseFields = (rel: string): BaseField[] =>
  parseFields(page(rel)).map((f) => ({
    name: f.name,
    label: f.label,
    hideInTable: f.hideInTable || undefined,
    hideInForm: f.hideInForm || undefined,
    required: f.required || undefined,
  }));

const MEDICINE_TUPLES = [
  ['ypCode', 'Mã thuốc', false, false, true],
  ['ypmc', 'Tên thuốc', false, false, true],
  ['py', 'Mã vần', false, false, true],
  ['jx', 'Mã dạng bào chế', false, false, false],
  ['bzdw', 'Đơn vị đóng gói', false, false, true],
  ['lsj', 'Giá bán lẻ', false, false, true],
  ['px', 'Thứ tự', false, false, false],
  ['dlCode', 'Nhóm lớn', false, false, true], // dot-1627 FK select
  ['sfdlMc', 'Nhóm lớn', false, true, false], // dot-1351 tier-2b, nhãn gốc dot-1428
  ['ypflMc', 'Phân loại', false, true, false], // dot-1351 tier-2b
  ['ypgg', 'Quy cách thuốc', false, false, true],
  ['jxmc', 'Dạng bào chế', false, true, false],
  ['jldw', 'Đơn vị liều', false, false, true],
  ['jl', 'Hệ số chuyển đổi liều', false, false, true],
  ['ybbz', 'Cờ BHYT', false, false, true],
  ['zfxz', 'Tính chất tự trả', false, false, true],
  ['zycldw', 'Đơn vị nội trú', false, false, true],
  ['mzcldw', 'Đơn vị ngoại trú', false, false, true],
  ['isSynch', 'Trạng thái đồng bộ BHYT', false, true, false], // dot-1428 tier-2c
  ['jzlx', 'Loại ghi sổ khu bệnh', true, false, true], // dot-1601
  ['jybz', 'Cờ thuốc cơ bản', true, false, true], // dot-1601
  ['zbbz', 'Hình thức đấu thầu', true, false, false], // dot-1627 dict
  ['yptssx', 'Thuộc tính thuốc', true, false, false], // dot-1627 dict
  ['tsypbz', 'Cờ thuốc đặc biệt', true, false, false], // dot-1627 dict
  ['zt', 'Trạng thái', false, false, false],
];

describe('dot-1340 tier-2 hideInForm BaseHosp', () => {
  it('doi-chieu-hang-muc: 2 tên cột-only không required, 2 mã required giữ nguyên', () => {
    expect(tuples('phuc-hoi/doi-chieu-hang-muc')).toEqual([
      ['kfsfxmName', 'Tên hạng mục phục hồi', false, true, false],
      ['xtsfxmName', 'Tên hạng mục hệ thống', false, true, false],
      ['kfsfxmCode', 'Mã phục hồi', false, false, true],
      ['xtsfxmCode', 'Mã hệ thống', false, false, true],
      ['xtsfxm_duration', 'Thời lượng', false, true, false], // dot-1351 tier-2b
      ['dj', 'Đơn giá', false, true, false], // dot-1351 tier-2b
    ]);
    const src = page('phuc-hoi/doi-chieu-hang-muc');
    expect(src).toContain("listAction: 'RehabChargeItemComparison_GetRehabChargeItemComparisonList'");
    expect(src).toContain("idField: 'sfxmdzId'");
    expect(src).toContain("formAction: 'RehabChargeItemComparison_GetFormJson'");
    expect(src).toContain("submitAction: 'RehabChargeItemComparison_SubmitForm'");
    expect(src).toContain("deleteAction: 'RehabChargeItemComparison_DeleteForm'");
    // Cột giữ cả 4 (tên join hiện ở bảng), form/payload chỉ còn 2 mã.
    expect(tableFields(asBaseFields('phuc-hoi/doi-chieu-hang-muc')).map((f) => f.name)).toEqual([
      'kfsfxmName',
      'xtsfxmName',
      'kfsfxmCode',
      'xtsfxmCode',
      'xtsfxm_duration', // dot-1351 tier-2b
      'dj', // dot-1351 tier-2b
    ]);
    expect(formFields(asBaseFields('phuc-hoi/doi-chieu-hang-muc')).map((f) => f.name)).toEqual([
      'kfsfxmCode',
      'xtsfxmCode',
    ]);
  });

  it.each(['du-lieu-co-ban/danh-muc-thuoc', 'du-lieu-co-ban/thuoc'])(
    '%s: jxmc cột-only không required, jx mã ghi thật nhãn Mã dạng bào chế',
    (rel) => {
      expect(tuples(rel)).toEqual(MEDICINE_TUPLES);
      const src = page(rel);
      expect(src).toContain("listAction: 'SysMedicine_GetGridJson'");
      expect(src).toContain("idField: 'ypId'");
      expect(src).toContain("formAction: 'SysMedicine_GetFormJson'");
      expect(src).toContain("submitAction: 'SysMedicine_SubmitForm'");
      expect(src).toContain('pharmacyEmpowerment: true');
      // Không hideInTable cho jx (cột mã trống là lỗi SQL backend, dot riêng):
      // bảng giữ cả jx + jxmc, form chỉ loại jxmc, jx vẫn nhập/gửi.
      // (hideInTable của jzlx/jybz dot-1601 + dict dot-1627 là field khác.)
      expect(src).toContain("{ name: 'jx', label: 'Mã dạng bào chế' }");
      const tableNames = tableFields(asBaseFields(rel)).map((f) => f.name);
      expect(tableNames).toContain('jx');
      expect(tableNames).toContain('jxmc');
      const formNames = formFields(asBaseFields(rel)).map((f) => f.name);
      expect(formNames).toContain('jx');
      expect(formNames).not.toContain('jxmc');
      // Hết trùng nhãn: đúng 1 field nhãn "Dạng bào chế" (jxmc cột-only).
      expect(parseFields(src).filter((f) => f.label === 'Dạng bào chế').map((f) => f.name)).toEqual([
        'jxmc',
      ]);
    },
  );

  it('không field nào ở 3 trang vừa hideInForm vừa required', () => {
    for (const rel of [
      'phuc-hoi/doi-chieu-hang-muc',
      'du-lieu-co-ban/danh-muc-thuoc',
      'du-lieu-co-ban/thuoc',
    ]) {
      for (const f of parseFields(page(rel))) {
        expect(f.hideInForm && f.required, `${rel}:${f.name}`).toBe(false);
      }
    }
  });
});
