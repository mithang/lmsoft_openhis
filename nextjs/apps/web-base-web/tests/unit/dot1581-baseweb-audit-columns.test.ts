import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1581 — cột audit grid gốc (CreateTime/LastModifyTime/CreatorCode)
 * cho 30 config BaseCrud web-base-web, chỉ cột có dữ liệu thật:
 * - Grid gốc: Base.Web Index nếu có, không thì HOSP.Web Index (các
 *   config chỉ có ở HOSP: SysChargeItem/SysMedicine/Department/Ward/
 *   ChargeCategory/User). Base.Web đa số chỉ Thời gian tạo/sửa cuối;
 *   Người tạo chỉ ở SysNation/SysNationality/SysMedicineClassification
 *   (Base) + 6 grid HOSP trên.
 * - VO/SELECT list: entity select * / IQueryable, a.* (SysChargeItem),
 *   dept.* (Department), sfxm.* (RehabChargeItem), tường minh
 *   CreatorCode/CreateTime/LastModifyTime (Ward/User) → đủ 3 cột.
 *   Ngoại lệ SysMedicineVO: SELECT GetPaginationList chỉ nạp
 *   x.CreateTime, không x.CreatorCode/x.LastModifyTime → chỉ thêm
 *   Thời gian tạo, không cột rỗng giả (residual backend SELECT).
 * - Cột hideInForm (chỉ bảng, không form/payload), nhãn đúng grid gốc,
 *   đặt cuối fields sau zt. LastModifierCode bổ sung ở dot-1591
 *   cho đúng 8 config CreatorCode (thứ tự gốc CreatorCode →
 *   CreateTime → LastModifierCode → LastModifyTime).
 * - flCode/badlCode/nbdlCode allowlist chưa duyệt không mở;
 *   zhxz/ypcd giữ nguyên.
 */
const CREATOR_ACTIONS = new Set([
  'SysChargeItem_GetGridJson',
  'Department_GetTreeGridJson',
  'Ward_GetGridJson',
  'ChargeCategory_GetTreeGridJson',
  'User_GetGridJson',
  'SysNation_GetGridJson',
  'SysNationality_GetGridJson',
  'SysMedicineClassification_GetGridJson',
]);
const LABELS: Record<string, string> = {
  CreatorCode: 'Người tạo',
  CreateTime: 'Thời gian tạo',
  LastModifierCode: 'Sửa cuối',
  LastModifyTime: 'Thời gian sửa cuối',
};

function crudPages(): { rel: string; src: string; action: string }[] {
  const appDir = join(root, 'src/app');
  const out: { rel: string; src: string; action: string }[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'page.tsx') {
        const src = readFileSync(p, 'utf8');
        const m = src.match(/listAction: '([^']+)'/);
        if (m && src.includes('BaseCrudClient')) {
          out.push({ rel: relative(appDir, p), src, action: m[1] });
        }
      }
    }
  };
  walk(appDir);
  return out;
}

/** Đoạn fields: [{...}] cân bằng ngoặc của config CRUD. */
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

describe('dot-1581 BaseWeb cột audit grid gốc vs VO', () => {
  it('30 config: cột audit đúng mapping grid gốc ∩ dữ liệu VO, hideInForm, cuối fields', () => {
    const pages = crudPages();
    expect(pages).toHaveLength(30);
    let auditCount = 0;
    for (const { rel, src, action } of pages) {
      const seg = fieldsSegment(src);
      const expected = CREATOR_ACTIONS.has(action)
        ? ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime']
        : action === 'SysMedicine_GetGridJson'
          ? ['CreateTime']
          : ['CreateTime', 'LastModifyTime'];
      auditCount += expected.length;
      for (const f of expected) {
        expect(seg, `${rel}:${f}`).toContain(
          `{ name: '${f}', label: '${LABELS[f]}', hideInForm: true }`,
        );
        expect(seg.split(`name: '${f}'`).length - 1, `${rel}:${f} đúng 1 lần`).toBe(1);
      }
      for (const f of ['CreatorCode', 'CreateTime', 'LastModifyTime', 'LastModifierCode']) {
        if (!expected.includes(f)) {
          expect(seg, `${rel}:${f} không thêm`).not.toContain(`name: '${f}'`);
        }
      }
      // Audit đứng cuối fields, ngay sau zt như grid gốc.
      const names = [...seg.matchAll(/\{ name: '(\w+)'/g)].map((m) => m[1]);
      expect(names.slice(-expected.length), rel).toEqual(expected);
      expect(names[names.length - expected.length - 1], rel).toBe('zt');
    }
    expect(auditCount).toBe(75); // 67 dot-1581 + 8 LastModifierCode dot-1591
  });

  it('grid gốc: Base.Web Thời gian tạo/sửa cuối; Người tạo ở 3 grid Base + grid HOSP', () => {
    const base = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Views';
    for (const c of [
      'SysGlobalConfig', 'Organize', 'Application', 'Duty', 'ItemsData',
      'ItemsType', 'SysDiagnosis', 'SysMedicineUsage', 'SysTCMSyndrome',
      'SysMedicineFormulation', 'SysMedicineUnit', 'SysMedicineStorageIOMode',
      'RehabChargeItem', 'RehabChargeClassification',
    ]) {
      const idx = readRepo(`${base}/${c}/Index.cshtml`);
      expect(idx, c).toContain("{ label: 'Thời gian tạo', name: 'CreateTime'");
      expect(idx, c).toContain("{ label: 'Thời gian sửa cuối', name: 'LastModifyTime'");
      expect(idx, c).not.toContain("name: 'CreatorCode'");
    }
    for (const c of ['SysNation', 'SysNationality', 'SysMedicineClassification']) {
      const idx = readRepo(`${base}/${c}/Index.cshtml`);
      expect(idx, c).toContain("{ label: 'Người tạo', name: 'CreatorCode'");
      expect(idx, c).toContain("{ label: 'Thời gian tạo', name: 'CreateTime'");
      expect(idx, c).toContain("{ label: 'Thời gian sửa cuối', name: 'LastModifyTime'");
    }
    const hosp = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views';
    for (const c of ['SysChargeItem', 'SysMedicine', 'Department', 'Ward', 'ChargeCategory', 'User']) {
      const idx = readRepo(`${hosp}/${c}/Index.cshtml`);
      expect(idx, c).toContain("label: 'Người tạo', name: 'CreatorCode'");
      expect(idx, c).toContain("{ label: 'Thời gian tạo', name: 'CreateTime'");
      expect(idx, c).toContain("{ label: 'Thời gian sửa cuối', name: 'LastModifyTime'");
    }
  });

  it('VO/SELECT list nạp thật: select */a.*/dept.*/sfxm.* + tường minh Ward/User', () => {
    const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure';
    expect(readRepo(`${infra}/Repository/SystemManage/SysGlobalConfigRepo.cs`))
      .toContain('select * from Sys_GlobalConfig');
    expect(readRepo(`${infra}/Repository/SystemManage/SysNationRepo.cs`))
      .toContain('select * from xt_mz');
    expect(readRepo(`${infra}/Repository/SystemManage/SysItemsDetailRepo.cs`))
      .toContain('select * from Sys_ItemsDetail');
    expect(readRepo(`${infra}/Repository/SystemManage/SysOrganizeRepo.cs`))
      .toContain('SELECT Sys_Organize.*');
    expect(readRepo(`${infra}/DomainServices/Settlement/SysChargeItemDmnService.cs`))
      .toContain('select a.*, b.dlmc sfdlmc');
    expect(readRepo(`${infra}/DomainServices/SystemManage/SysOrganizeDmnService.cs`))
      .toContain('dept.*');
    expect(readRepo(`${infra}/DomainServices/Rehabilitation/RehabilitationDmnService.cs`))
      .toContain('SELECT sfxm.*,');
    const ward = readRepo(`${infra}/Repository/Settlement/SysWardRepo.cs`);
    expect(ward).toContain('bq.CreatorCode,bq.CreateTime,bq.LastModifyTime');
    const user = readRepo(`${infra}/DomainServices/SystemManage/SysUserDmnService.cs`);
    expect(user).toContain('a.CreateTime');
    expect(user).toContain(',a.CreatorCode');
    expect(user).toContain(',a.LastModifyTime');
  });

  it('SysMedicine: SELECT chỉ x.CreateTime → không thêm CreatorCode/LastModifyTime rỗng giả', () => {
    const svc = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    const start = svc.indexOf('public IList<SysMedicineVO> GetPaginationList(');
    const end = svc.indexOf('public IList<SysMedicineVO> GetPaginationListdm(');
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const method = svc.slice(start, end);
    expect(method).toContain('x.CreateTime');
    expect(method).not.toContain('x.CreatorCode');
    expect(method).not.toContain('x.LastModifyTime');
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    expect(page).toContain("{ name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }");
    expect(fieldsSegment(page)).not.toContain("name: 'CreatorCode'");
    expect(fieldsSegment(page)).not.toContain("name: 'LastModifyTime'");
  });

  it('flCode/badlCode/nbdlCode/zhxz/ypcd giữ nguyên, allowlist không mở', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
    const drug = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(drug).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");
  });
});
