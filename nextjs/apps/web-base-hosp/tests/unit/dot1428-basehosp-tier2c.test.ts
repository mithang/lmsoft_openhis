import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1428 (BaseHosp tier-2c, FE-only, xếp chồng dot-1426): residual
// dot-1351-verify §4 — cột VO/SQL đã nạp nhưng FE chưa khai:
// - Thuốc isSynch: SysMedicineDmnService.GetPaginationList SQL alias
//   `case when d.ybdm IS NULL then '2' ... end isSynch` (cùng công thức
//   hạng mục phí dot-1364 -> STATUS_LABELS issynch áp dụng), VO
//   SysMedicineVO.isSynch (string); SysMedicineEntity không có isSynch,
//   hideInForm nên form/payload không đổi.
// - nguoi-dung OrganizeName: SysUserDmnService.GetPagintionList SQL
//   `org.Name OrganizeName`, VO SysUserVO.OrganizeName (string);
//   SysUserEntity không có OrganizeName, hideInForm như nhan-vien
//   (dot-1373, nhãn 'Tên cơ sở').
// - Nhãn sfdlmc/sfdlMc theo gốc .NET HOSP.Web (gốc tự khác nhau theo
//   loại trang, không ép một nhãn): SysChargeItem/Index.cshtml +
//   CommonLibrary/Index.cshtml:837 sfdlmc = 'Nhóm thu phí lớn';
//   SysMedicine/Index.cshtml + CommonLibrary/Index.cshtml:322/709
//   sfdlMc = 'Nhóm lớn'. Nhãn cũ FE ('Tên nhóm phí'/'Nhóm phí') không
//   khớp gốc ở cả hai nhóm.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { formFields, tableFields, type BaseField } from '@/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src/app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');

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

const asBaseFields = (rel: string): BaseField[] =>
  parseFields(page(rel)).map((f) => ({
    name: f.name,
    label: f.label,
    hideInTable: f.hideInTable || undefined,
    hideInForm: f.hideInForm || undefined,
    required: f.required || undefined,
  }));

function expectHideInFormColumn(rel: string, name: string, label: string) {
  const matches = parseFields(page(rel)).filter((f) => f.name === name);
  expect(matches, `${rel}:${name} phải khai đúng 1 lần`).toHaveLength(1);
  expect(
    [matches[0].name, matches[0].label, matches[0].hideInTable, matches[0].hideInForm, matches[0].required],
    `${rel}:${name}`,
  ).toEqual([name, label, false, true, false]);
  expect(tableFields(asBaseFields(rel)).map((f) => f.name), `${rel}:${name} hiện cột`).toContain(name);
  expect(formFields(asBaseFields(rel)).map((f) => f.name), `${rel}:${name} vắng form/payload`).not.toContain(name);
}

describe('dot-1428 tier-2c cột còn lại BaseHosp', () => {
  it.each(['du-lieu-co-ban/danh-muc-thuoc', 'du-lieu-co-ban/thuoc'])(
    '%s: isSynch hideInForm nhãn đồng bộ BHYT như hạng mục phí',
    (rel) => {
      expectHideInFormColumn(rel, 'isSynch', 'Trạng thái đồng bộ BHYT');
      expect(page(rel)).toContain("{ name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true }");
    },
  );

  it('to-chuc/nguoi-dung: OrganizeName hideInForm nhãn Tên cơ sở', () => {
    expectHideInFormColumn('to-chuc/nguoi-dung', 'OrganizeName', 'Tên cơ sở');
    expect(page('to-chuc/nguoi-dung')).toContain(
      "{ name: 'OrganizeName', label: 'Tên cơ sở', hideInForm: true }",
    );
  });

  it.each([
    'du-lieu-co-ban/danh-muc-thu-phi',
    'du-lieu-co-ban/vat-tu',
    'thanh-toan/hang-muc-phi',
  ])('%s: sfdlmc nhãn gốc Nhóm thu phí lớn, hết nhãn cũ', (rel) => {
    expectHideInFormColumn(rel, 'sfdlmc', 'Nhóm thu phí lớn');
    expect(page(rel)).not.toContain("label: 'Tên nhóm phí'");
  });

  it.each(['du-lieu-co-ban/danh-muc-thuoc', 'du-lieu-co-ban/thuoc'])(
    '%s: sfdlMc nhãn gốc Nhóm lớn, hết nhãn cũ',
    (rel) => {
      expectHideInFormColumn(rel, 'sfdlMc', 'Nhóm lớn');
      expect(page(rel)).not.toContain("label: 'Nhóm phí'");
    },
  );

  it('he-thong/thu-vien-chung: sfdlMc nhãn gốc Nhóm lớn (field thường, không hideInForm)', () => {
    const matches = parseFields(page('he-thong/thu-vien-chung')).filter((f) => f.name === 'sfdlMc');
    expect(matches).toHaveLength(1);
    expect([matches[0].label, matches[0].hideInForm, matches[0].required]).toEqual(['Nhóm lớn', false, false]);
    expect(page('he-thong/thu-vien-chung')).not.toContain("label: 'Nhóm phí'");
  });
});
