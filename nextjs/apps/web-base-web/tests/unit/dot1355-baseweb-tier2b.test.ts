// dot-1355 BaseWeb tier-2b (FE-only): cột VO SQL đã select nhưng FE chưa
// khai (basehosp-tier2-scan.md §4.3), kiểm độc lập từng cột 2026-12-20:
// - danh-muc-thuoc sfdlMc/ypflMc: SysMedicineVO + SQL list/form join
//   c.dlmc/f.ypflmc; submit Ent<SysMedicineVO> nhưng service không đọc
//   model.sfdlMc/model.ypflMc (grep = 0).
// - danh-muc-thu-phi sfdlmc/isSynch: SysChargeItemVO + SQL a.*,
//   b.dlmc sfdlmc, case isSynch; submit Ent<SysChargeItemEntity> không có
//   2 field.
// - phuc-hoi/khoan-thu sfflName: RehabChargeItemVO + SQL sfxm.*,
//   sffl.Name; submit Ent<RehabChargeItemEntity> không có field.
// - du-lieu-co-ban/khoa OrganizeName/gjksmc: SysDepartmentVO + SQL
//   de.Name gjksmc, org.Name OrganizeName, dept.* (TreeRow serialize VO);
//   submit Ent<SysDepartmentEntity> không có 2 field.
// - quan-tri/nguoi-dung gh/Name/DepartmentName/Locked: SysUserVO + SQL
//   select tường minh c.gh,c.Name,dept.Name,logon.Locked; submit
//   Ent<SysUserEntity> không có 4 field.
// Tất cả hideInForm:true, không required (cột-only, không vào payload).
// Không backend SELECT SysMedicine, không cột stored-proc/không xác định.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { formFields, tableFields, type BaseField } from '@/components/BaseCrudClient';

const srcDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const appDir = join(srcDir, 'app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');

/**
 * Trích đoạn fields: [{...}] của config CRUD cân bằng ngoặc (bỏ qua
 * options lồng). Neo 'fields: [{' vì danh-muc-thuoc còn fields: ['jl',...]
 * của ServerPagedBrowse đứng trước config.
 */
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
  hideInTable: boolean;
  hideInForm: boolean;
  required: boolean;
  createOnly: boolean;
  submitAs: boolean;
  password: boolean;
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
      createOnly: /createOnly: true/.test(chunk),
      submitAs: /submitAs:/.test(chunk),
      password: /type: 'password'/.test(chunk),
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


const TIER2B: Record<string, [string, string][]> = {
  'danh-muc-thuoc': [['sfdlMc', 'Tên nhóm phí'], ['ypflMc', 'Tên phân loại thuốc']],
  'danh-muc-thu-phi': [['sfdlmc', 'Tên nhóm phí'], ['isSynch', 'Trạng thái đồng bộ BHYT']],
  'phuc-hoi/khoan-thu': [['sfflName', 'Tên phân loại phí']],
  'du-lieu-co-ban/khoa': [['OrganizeName', 'Cơ sở'], ['gjksmc', 'Khoa BHYT']],
  'quan-tri/nguoi-dung': [
    ['gh', 'Mã nhân viên'],
    ['Name', 'Tên nhân viên'],
    ['DepartmentName', 'Khoa'],
    ['Locked', 'Khóa tài khoản'],
  ],
};

describe('dot-1355 tier-2b: 11 cột VO hideInForm ở 5 trang', () => {
  for (const [rel, cols] of Object.entries(TIER2B)) {
    it(`${rel}: cột tier-2b đúng tên/nhãn, hideInForm, không required/hideInTable`, () => {
      const fields = parseFields(page(rel));
      for (const [name, label] of cols) {
        const f = fields.filter((x) => x.name === name);
        expect(f, `${rel}:${name} đúng 1 lần`).toHaveLength(1);
        expect(f[0].label).toBe(label);
        expect(f[0].hideInForm).toBe(true);
        expect(f[0].required).toBe(false);
        expect(f[0].hideInTable).toBe(false);
        expect(f[0].createOnly).toBe(false);
        expect(f[0].submitAs).toBe(false);
      }
      // Cột hiện ở bảng, vắng ở form/payload (helper dot-1343).
      const table = tableFields(asBaseFields(rel)).map((f) => f.name);
      const form = formFields(asBaseFields(rel)).map((f) => f.name);
      for (const [name] of cols) {
        expect(table).toContain(name);
        expect(form).not.toContain(name);
      }
    });
  }

  it('field ghi thật kề cột tier-2b giữ nguyên required/form', () => {
    const keep: Record<string, string[]> = {
      'danh-muc-thuoc': ['dlCode', 'jxmc'],
      'danh-muc-thu-phi': ['sfdlCode'],
      'phuc-hoi/khoan-thu': ['sfflCode'],
      'du-lieu-co-ban/khoa': ['Name', 'Code'],
      'quan-tri/nguoi-dung': ['Account'],
    };
    for (const [rel, names] of Object.entries(keep)) {
      const fields = parseFields(page(rel));
      for (const n of names) {
        const f = fields.find((x) => x.name === n);
        expect(f, `${rel}:${n}`).toBeTruthy();
        if (n !== 'jxmc') {
          expect(f!.required, `${rel}:${n} required`).toBe(true);
          expect(f!.hideInForm).toBe(false);
        }
      }
    }
  });

  it('quét 30 config: hideInForm không kèm required/hideInTable/createOnly/submitAs/password', () => {
    const pages = allCrudPages(appDir);
    expect(pages.length).toBeGreaterThanOrEqual(30);
    let hideInFormCount = 0;
    for (const { rel, src } of pages) {
      for (const f of parseFields(src)) {
        if (!f.hideInForm) continue;
        hideInFormCount++;
        expect(f.required, `${rel}:${f.name}`).toBe(false);
        expect(f.hideInTable, `${rel}:${f.name}`).toBe(false);
        expect(f.createOnly, `${rel}:${f.name}`).toBe(false);
        expect(f.submitAs, `${rel}:${f.name}`).toBe(false);
        expect(f.password, `${rel}:${f.name}`).toBe(false);
      }
    }
    // 11 tier-2b + jxmc dot-1343 + isSynch thuốc/OrganizeName người dùng
    // dot-1366 = 14 + 67 cột audit dot-1581 + 8 LastModifierCode
    // dot-1591 = 89 + 3 SysMedicine audit dot-1598 = 92
    // + 2 UploadYB/RevokeYB Department dot-1613 = 94
    // + 6 dot-1626 (fjmc ChargeCategory, Description User,
    // djdw/ypbzdm/mzzybz/cxjje SysMedicine) = 100
    // + 28 dot-1669 (14 trang × CreatorCode/LastModifierCode
    // union grid HOSP) = 128; -1 dot-1752 cxjje vào form (ybdj alias) = 127;
    // +7 cột AllowEdit hideInForm: dot-1815 ItemsData 4 trang +
    // dot-1842 Organize 2 trang + dot-1856 SysTCMSyndrome 1 trang = 134;
    // vòng 20 S1 bỏ 4 cột ItemsData (Base Web gốc không có) = 130;
    // vòng 23 S1 bỏ cột AllowEdit chứng hậu (cùng lý do) = 129.
    expect(hideInFormCount).toBe(129);
  });
});
