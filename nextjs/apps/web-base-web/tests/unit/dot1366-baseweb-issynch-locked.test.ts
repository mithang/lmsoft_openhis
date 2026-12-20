// dot-1366 BaseWeb isSynch/Locked nhãn + cột bổ sung (FE-only), đóng
// residual dot-1355. Kiểm 3 chiều gốc 2026-12-20:
// - Thuốc isSynch: SysMedicineVO.isSynch (string, "Đã đồng bộ BHYT chưa")
//   + SQL GetPaginationList case ybdm IS NULL->'2', ybdm có và
//   LastYBUploadTime>=LastModifyTime->'1', còn lại->'0'; submit
//   Ent<SysMedicineVO> nhưng SubmitMedicine không đọc model.isSynch.
//   Formatter grid gốc: '0' nút tải BHYT bật, '1' tắt, còn lại trống.
//   => 0 Chưa đồng bộ BHYT, 1 Đã đồng bộ BHYT, 2 Chưa có mã BHYT.
// - Hạng mục phí isSynch: cùng case SQL SysChargeItem (dot-1355 đã thêm
//   cột), nay gắn cùng map nhãn.
// - Người dùng OrganizeName: SysUserVO.OrganizeName + SQL
//   org.Name OrganizeName (GetPagintionList, Safe chỉ cắt secret);
//   submit Ent<SysUserEntity> không có field; grid gốc 'Tên cơ sở' hiện.
// - Locked: SysUserVO bool? + SQL logon.Locked; entity SysUserLogOn
//   "true Khóa, ngược lại chưa khóa"; Disabled/Enabled đặt true/false.
//   Formatter gốc gộp zt (true hoặc zt!=1 -> Vô hiệu) nên KHÔNG map
//   Locked đơn lẻ thành Vô hiệu/Bình thường; map đúng boolean:
//   true Đã khóa, false Chưa khóa, null giữ '—' (không có dòng logon).
// Tất cả hideInForm:true, không required (cột-only, không vào payload).
// valueLabels chỉ hiển thị bảng; mã lạ giữ nguyên. Không backend.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => (v === null || v === undefined || v === '' ? '—' : String(v)),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import {
  cellDisplayValue,
  formFields,
  tableFields,
  type BaseField,
} from '@/components/BaseCrudClient';

const srcDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const appDir = join(srcDir, 'app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');
const client = readFileSync(join(srcDir, 'components/BaseCrudClient.tsx'), 'utf8');

function fieldsSegment(src: string): string {
  const start = src.indexOf('fields: [{');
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
  hideInForm: boolean;
  required: boolean;
  valueLabels: Record<string, string> | null;
}

function parseFields(src: string): ParsedField[] {
  const seg = fieldsSegment(src);
  const starts = [...seg.matchAll(/\{ name: '([^']+)', label: '([^']+)'/g)];
  return starts.map((m, i) => {
    const chunk = seg.slice(m.index, starts[i + 1]?.index ?? seg.length);
    const vl = chunk.match(/valueLabels: \{([^}]*)\}/);
    const valueLabels = vl
      ? Object.fromEntries(
          [...vl[1].matchAll(/'([^']+)': '([^']+)'/g)].map((e) => [e[1], e[2]]),
        )
      : null;
    return {
      name: m[1],
      label: m[2],
      hideInForm: /hideInForm: true/.test(chunk),
      required: /required: true/.test(chunk),
      valueLabels,
    };
  });
}

const asBaseFields = (rel: string): BaseField[] =>
  parseFields(page(rel)).map((f) => ({
    name: f.name,
    label: f.label,
    hideInForm: f.hideInForm || undefined,
    required: f.required || undefined,
    valueLabels: f.valueLabels ?? undefined,
  }));

function allCrudPages(dir: string, prefix = ''): { rel: string; src: string }[] {
  const out: { rel: string; src: string }[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...allCrudPages(join(dir, e.name), rel));
    else if (e.name === 'page.tsx') {
      const src = readFileSync(join(dir, e.name), 'utf8');
      if (src.includes('BaseCrudClient config')) out.push({ rel, src });
    }
  }
  return out;
}

const ISSYNCH_LABELS = {
  '0': '0 — Chưa đồng bộ BHYT',
  '1': '1 — Đã đồng bộ BHYT',
  '2': '2 — Chưa có mã BHYT',
};
const LOCKED_LABELS = { true: 'Đã khóa', false: 'Chưa khóa' };

describe('dot-1366 cột bổ sung hideInForm', () => {
  it('danh-muc-thuoc: isSynch đúng 1 lần, cột-only, map 0/1/2', () => {
    const fields = parseFields(page('danh-muc-thuoc'));
    const f = fields.filter((x) => x.name === 'isSynch');
    expect(f).toHaveLength(1);
    expect(f[0].label).toBe('Trạng thái đồng bộ BHYT');
    expect(f[0].hideInForm).toBe(true);
    expect(f[0].required).toBe(false);
    expect(f[0].valueLabels).toEqual(ISSYNCH_LABELS);
    expect(tableFields(asBaseFields('danh-muc-thuoc')).map((x) => x.name)).toContain('isSynch');
    expect(formFields(asBaseFields('danh-muc-thuoc')).map((x) => x.name)).not.toContain('isSynch');
  });

  it('danh-muc-thu-phi: isSynch (dot-1355) gắn cùng map 0/1/2', () => {
    const f = parseFields(page('danh-muc-thu-phi')).filter((x) => x.name === 'isSynch');
    expect(f).toHaveLength(1);
    expect(f[0].hideInForm).toBe(true);
    expect(f[0].required).toBe(false);
    expect(f[0].valueLabels).toEqual(ISSYNCH_LABELS);
  });

  it('quan-tri/nguoi-dung: OrganizeName Tên cơ sở giữa Name/DepartmentName + Locked map boolean', () => {
    const fields = parseFields(page('quan-tri/nguoi-dung'));
    const names = fields.map((x) => x.name);
    expect(names.indexOf('OrganizeName')).toBe(names.indexOf('Name') + 1);
    expect(names.indexOf('DepartmentName')).toBe(names.indexOf('OrganizeName') + 1);
    const org = fields.filter((x) => x.name === 'OrganizeName');
    expect(org).toHaveLength(1);
    expect(org[0].label).toBe('Tên cơ sở');
    expect(org[0].hideInForm).toBe(true);
    expect(org[0].required).toBe(false);
    const locked = fields.filter((x) => x.name === 'Locked');
    expect(locked).toHaveLength(1);
    expect(locked[0].label).toBe('Khóa tài khoản');
    expect(locked[0].hideInForm).toBe(true);
    expect(locked[0].valueLabels).toEqual(LOCKED_LABELS);
    const table = tableFields(asBaseFields('quan-tri/nguoi-dung')).map((x) => x.name);
    const form = formFields(asBaseFields('quan-tri/nguoi-dung')).map((x) => x.name);
    expect(table).toContain('OrganizeName');
    expect(table).toContain('Locked');
    expect(form).not.toContain('OrganizeName');
    expect(form).not.toContain('Locked');
  });

  it('valueLabels chỉ ở đúng field đã duyệt (dot-1626 thêm zfxz/cxjje SysChargeItem, dllb/sn ChargeCategory, mzzybz/cxjje SysMedicine), không lậu trang khác', () => {
    const found: string[] = [];
    for (const { rel, src } of allCrudPages(appDir)) {
      for (const f of parseFields(src)) {
        if (f.valueLabels) {
          found.push(`${rel}:${f.name}`);
          if (
            [
              'phuc-hoi/khoan-thu/page.tsx:CollectionMethod',
              'danh-muc-thuoc/page.tsx:zfxz',
              // dot-1626: zfxz SysChargeItem + dllb ChargeCategory
              // select required form gốc, nhãn cột theo enum/formatter.
              'danh-muc-thu-phi/page.tsx:zfxz',
              'du-lieu-co-ban/nhom-thu-phi/page.tsx:dllb',
              // dot-1808: mzzybz/crkbz/yplx select required form gốc,
              // nhãn cột theo formatter Index gốc.
              'du-lieu-co-ban/nhom-thu-phi/page.tsx:mzzybz',
              'du-lieu-co-ban/khoa/page.tsx:mzzybz',
              'du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx:crkbz',
              'du-lieu-co-ban/cach-dung-thuoc/page.tsx:yplx',
              // dot-1886 fix-forward verify dot-1875 FAIL: 4 field
              // valueLabels select required form gốc dot-1875
              // (mzzybz/ssdj/ybbz thu-phi, ybbz thuoc) thuộc nhánh
              // này, không phải cột-only hideInForm.
              'danh-muc-thu-phi/page.tsx:mzzybz',
              'danh-muc-thu-phi/page.tsx:ssdj',
              'danh-muc-thu-phi/page.tsx:ybbz',
              'danh-muc-thuoc/page.tsx:ybbz',
            ].includes(`${rel}:${f.name}`)
          ) {
            // dot-1613: CollectionMethod select required form gốc
            // RehabChargeItem, nhãn cột theo enum; zfxz select required
            // dot-1427 (danh sách cũ thiếu, test đỏ sẵn từ dot-1427).
            // Không phải cột-only.
            expect(f.hideInForm, `${rel}:${f.name}`).toBe(false);
            expect(f.required, `${rel}:${f.name}`).toBe(true);
          } else if (
            [
              // dot-1626: cxjje/sn number tùy chọn form gốc, nhãn cột
              // formatter 0/null (cxjje 0.00, sn null->0).
              // dot-1752: cxjje SysMedicine vào form+cột như alias
              // ybdj gốc (number tùy chọn, không hideInForm).
              'danh-muc-thu-phi/page.tsx:cxjje',
              'danh-muc-thuoc/page.tsx:cxjje',
              'du-lieu-co-ban/nhom-thu-phi/page.tsx:sn',
            ].includes(`${rel}:${f.name}`)
          ) {
            expect(f.hideInForm, `${rel}:${f.name}`).toBe(false);
            expect(f.required, `${rel}:${f.name}`).toBe(false);
          } else {
            expect(f.hideInForm, `${rel}:${f.name}`).toBe(true);
            expect(f.required, `${rel}:${f.name}`).toBe(false);
          }
        }
      }
    }
    expect(found.sort()).toEqual([
      // dot-1842: AllowEdit Organize cột-only hideInForm 2 trang cơ sở.
      'co-so/chi-tiet/page.tsx:AllowEdit',
      'co-so/page.tsx:AllowEdit',
      'danh-muc-thu-phi/page.tsx:cxjje',
      'danh-muc-thu-phi/page.tsx:isSynch',
      // dot-1875: valueLabels select mzzybz/ssdj/ybbz (ô bảng hiện nhãn
      // thay mã thô, đúng options form gốc + formatter mzzybz SysMedicine).
      'danh-muc-thu-phi/page.tsx:mzzybz',
      'danh-muc-thu-phi/page.tsx:ssdj',
      'danh-muc-thu-phi/page.tsx:ybbz',
      'danh-muc-thu-phi/page.tsx:zfxz',
      'danh-muc-thuoc/page.tsx:cxjje',
      'danh-muc-thuoc/page.tsx:isSynch',
      'danh-muc-thuoc/page.tsx:mzzybz',
      'danh-muc-thuoc/page.tsx:ybbz',
      'danh-muc-thuoc/page.tsx:zfxz',
      'du-lieu-co-ban/cach-dung-thuoc/page.tsx:yplx',
      // dot-1856: AllowEdit TCM cột suy hideInForm.
      'du-lieu-co-ban/chung-hau-dong-y/page.tsx:AllowEdit',
      'du-lieu-co-ban/khoa/page.tsx:RevokeYB',
      'du-lieu-co-ban/khoa/page.tsx:UploadYB',
      // dot-1822 fix-forward verify dot-1815: sort JS code-unit
      // 'R'/'U' < 'm' nên mzzybz đứng sau RevokeYB/UploadYB.
      'du-lieu-co-ban/khoa/page.tsx:mzzybz',
      // dot-1815: AllowEdit ItemsData cột-only hideInForm.
      'du-lieu-co-ban/ma-loi/page.tsx:AllowEdit',
      'du-lieu-co-ban/nhom-thu-phi/page.tsx:dllb',
      'du-lieu-co-ban/nhom-thu-phi/page.tsx:mzzybz',
      'du-lieu-co-ban/nhom-thu-phi/page.tsx:sn',
      'du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx:crkbz',
      'du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx:AllowEdit',
      'du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx:AllowEdit',
      'phuc-hoi/khoan-thu/page.tsx:CollectionMethod',
      'quan-tri/nguoi-dung/page.tsx:Locked',
      'tu-dien/page.tsx:AllowEdit',
    ]);
  });
});

describe('dot-1366 cellDisplayValue', () => {
  const isSynch: Pick<BaseField, 'name' | 'valueLabels'> = {
    name: 'isSynch',
    valueLabels: ISSYNCH_LABELS,
  };
  const locked: Pick<BaseField, 'name' | 'valueLabels'> = {
    name: 'Locked',
    valueLabels: LOCKED_LABELS,
  };

  it('isSynch 0/1/2 theo SQL gốc; mã lạ/null giữ nguyên', () => {
    expect(cellDisplayValue(isSynch, '0')).toBe('0 — Chưa đồng bộ BHYT');
    expect(cellDisplayValue(isSynch, '1')).toBe('1 — Đã đồng bộ BHYT');
    expect(cellDisplayValue(isSynch, '2')).toBe('2 — Chưa có mã BHYT');
    expect(cellDisplayValue(isSynch, 1)).toBe('1 — Đã đồng bộ BHYT');
    expect(cellDisplayValue(isSynch, '3')).toBe('3');
    expect(cellDisplayValue(isSynch, null)).toBe('—');
    expect(cellDisplayValue(isSynch, undefined)).toBe('—');
  });

  it('Locked boolean true/false; null không bịa Chưa khóa', () => {
    expect(cellDisplayValue(locked, true)).toBe('Đã khóa');
    expect(cellDisplayValue(locked, false)).toBe('Chưa khóa');
    expect(cellDisplayValue(locked, null)).toBe('—');
    expect(cellDisplayValue(locked, undefined)).toBe('—');
  });

  it('zt giữ nhãn cũ, field thường passthrough formatCellValue', () => {
    expect(cellDisplayValue({ name: 'zt' }, '1')).toBe('Đang dùng (1)');
    expect(cellDisplayValue({ name: 'zt' }, '0')).toBe('Ngừng dùng (0)');
    expect(cellDisplayValue({ name: 'zt' }, '9')).toBe('9');
    expect(cellDisplayValue({ name: 'ypmc' }, 'Paracetamol')).toBe('Paracetamol');
    expect(cellDisplayValue({ name: 'ypmc' }, null)).toBe('—');
  });

  it('render bảng dùng cellDisplayValue + cột mang valueLabels từ field', () => {
    expect(client).toContain(
      'cellDisplayValue({ name: c.key, valueLabels: c.valueLabels, displayDecimals: c.displayDecimals }, row[c.key])',
    );
    expect(client).toContain('valueLabels: f.valueLabels');
  });
});
