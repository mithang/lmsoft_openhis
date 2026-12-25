import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1351 (BaseHosp tier-2b, FE-only) theo basehosp-tier2-scan.md §4.3
// (W222), xếp chồng dot-1340. Cột VO đã được SQL list select nhưng FE chưa
// khai -> thêm hideInForm: true, không required, giữ cột hiển thị; form/
// payload không đổi vì submit entity không có các field này (thuốc submit
// Ent<SysMedicineVO> nhưng service không đọc model.sfdlMc/ypflMc). Kiểm độc
// lập từng cột: SQL select thật + VO property + submit không đọc + nhãn
// tiếng Việt theo tiền lệ FE (thu-vien-chung sfdlMc/ypflMc, khu-phong bqmc,
// nhan-vien gh/Name, quan-he-uy-quyen-thuoc DepartmentName). KHÔNG thêm
// nhan-vien DepartmentName/OrganizeName (list qua stored proc wj_xtrycx chưa
// verify), không BaseWeb, không backend SysMedicine SELECT.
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

const asBaseFields = (rel: string): BaseField[] =>
  parseFields(page(rel)).map((f) => ({
    name: f.name,
    label: f.label,
    hideInTable: f.hideInTable || undefined,
    hideInForm: f.hideInForm || undefined,
    required: f.required || undefined,
  }));

// [trang, [[name, label], ...] cột tier-2b thêm] — tuple khóa: mỗi cột phải
// hideInForm=true, hideInTable=false, required=false, hiện ở bảng, vắng ở
// form/payload.
const TIER2B: Array<[string, Array<[string, string]>]> = [
  [
    'du-lieu-co-ban/danh-muc-thuoc',
    [
      ['sfdlMc', 'Nhóm lớn'],
      ['ypflMc', 'Phân loại'],
    ],
  ],
  [
    'du-lieu-co-ban/thuoc',
    [
      ['sfdlMc', 'Nhóm lớn'],
      ['ypflMc', 'Phân loại'],
    ],
  ],
  [
    'thanh-toan/hang-muc-phi',
    [
      ['sfdlmc', 'Nhóm thu phí lớn'],
      ['isSynch', 'Trạng thái đồng bộ BHYT'],
    ],
  ],
  [
    'du-lieu-co-ban/danh-muc-thu-phi',
    [
      ['sfdlmc', 'Nhóm thu phí lớn'],
      ['isSynch', 'Trạng thái đồng bộ BHYT'],
    ],
  ],
  [
    'du-lieu-co-ban/vat-tu',
    [
      ['sfdlmc', 'Nhóm thu phí lớn'],
      ['isSynch', 'Trạng thái đồng bộ BHYT'],
    ],
  ],
  ['phuc-hoi/hang-muc-phi', [['sfflName', 'Phân loại']]],
  [
    'phuc-hoi/doi-chieu-hang-muc',
    [
      ['xtsfxm_duration', 'HIS Thời lượng hạng mục'],
      ['dj', 'HIS Đơn giá hạng mục'],
    ],
  ],
  [
    'thanh-toan/giuong-benh',
    [
      ['bqmc', 'Khu bệnh'], // dot-1627 nhãn grid gốc
      ['bfNo', 'Phòng bệnh'],
    ],
  ],
  [
    'thanh-toan/phong-benh',
    [
      ['bqmc', 'Khu bệnh'],
      ['ksmc', 'Khoa'],
    ],
  ],
  ['thanh-toan/quan-he-phan-loai-phi', [['dlmc', 'Tên nhóm lớn']]],
  [
    'to-chuc/khoa-phong',
    [
      ['OrganizeName', 'Cơ sở'],
      ['gjksmc', 'Khoa BHYT'],
    ],
  ],
  [
    'to-chuc/nguoi-dung',
    [
      ['gh', 'Mã nhân viên'],
      ['Name', 'Họ tên'],
      ['DepartmentName', 'Tên khoa'],
      ['Locked', 'Cho phép đăng nhập'], // dot-1587: nhan cot goc User/Index
    ],
  ],
  // dot-2400: nut-chuc-nang chuyển client riêng (không còn fields
  // config generic); cột IsOpenToOrg 'Mở cho cơ sở' khóa ở dot2400.
];

describe('dot-1351 tier-2b cột VO hideInForm BaseHosp', () => {
  it.each(TIER2B)('%s: cột thêm đúng tuple, hiện bảng, vắng form', (rel, added) => {
    const fields = parseFields(page(rel));
    for (const [name, label] of added) {
      const matches = fields.filter((f) => f.name === name);
      expect(matches, `${rel}:${name} phải khai đúng 1 lần`).toHaveLength(1);
      expect(
        [matches[0].name, matches[0].label, matches[0].hideInTable, matches[0].hideInForm, matches[0].required],
        `${rel}:${name}`,
      ).toEqual([name, label, false, true, false]);
    }
    const tableNames = tableFields(asBaseFields(rel)).map((f) => f.name);
    const formNames = formFields(asBaseFields(rel)).map((f) => f.name);
    for (const [name] of added) {
      expect(tableNames, `${rel}:${name} phải hiện cột`).toContain(name);
      expect(formNames, `${rel}:${name} không vào form/payload`).not.toContain(name);
    }
  });

  it('tổng 12 trang / 24 cột tier-2b, không trang nào hideInForm+required', () => {
    // dot-2400: nut-chuc-nang rời danh sách generic (client riêng).
    expect(TIER2B).toHaveLength(12);
    expect(TIER2B.reduce((n, [, added]) => n + added.length, 0)).toBe(24);
    for (const [rel] of TIER2B) {
      for (const f of parseFields(page(rel))) {
        expect(f.hideInForm && f.required, `${rel}:${f.name}`).toBe(false);
      }
    }
  });

  it('nhan-vien DepartmentName/OrganizeName: dot-1373 đã thêm hideInForm (khóa chi tiết ở dot1373 test)', () => {
    const fields = parseFields(page('to-chuc/nhan-vien'));
    for (const name of ['DepartmentName', 'OrganizeName']) {
      const matches = fields.filter((f) => f.name === name);
      expect(matches, name).toHaveLength(1);
      expect(matches[0].hideInForm, name).toBe(true);
      expect(matches[0].required, name).toBe(false);
    }
  });
});
