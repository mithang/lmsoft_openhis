import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1598 — residual SysMedicine của dot-1581/1591: grid gốc HOSP.Web
 * SysMedicine/Index có đủ 4 cột audit (Người tạo/Thời gian tạo/Sửa
 * cuối/Thời gian sửa cuối), SysMedicineVO + SysMedicineEntity (xt_yp)
 * khai đủ 4 prop, nhưng SELECT GetPaginationList/GetPaginationListdm
 * chỉ nạp x.CreateTime nên FE danh-muc-thuoc chỉ hiện Thời gian tạo.
 * Bổ sung x.CreatorCode/x.LastModifierCode/x.LastModifyTime vào cả 2
 * SELECT list + 3 cột hideInForm FE đúng thứ tự grid gốc (chỉ bảng,
 * không form/payload; BFF cấm creatorcode/lastmodifiercode).
 * flCode/badlCode/nbdlCode allowlist chưa duyệt không tự mở;
 * zhxz/ypcd giữ nguyên.
 */
const AUDIT: [string, string][] = [
  ['CreatorCode', 'Người tạo'],
  ['CreateTime', 'Thời gian tạo'],
  ['LastModifierCode', 'Sửa cuối'],
  ['LastModifyTime', 'Thời gian sửa cuối'],
];
const SVC =
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs';

describe('dot-1598 BaseWeb SysMedicine đủ 4 cột audit', () => {
  it('FE danh-muc-thuoc: 4 cột hideInForm cuối fields sau zt, đúng thứ tự', () => {
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    for (const [f, label] of AUDIT) {
      expect(page).toContain(`{ name: '${f}', label: '${label}', hideInForm: true }`);
      expect(page.split(`name: '${f}'`).length - 1).toBe(1);
    }
    const names = [...page.matchAll(/\{ name: '(\w+)'/g)].map((m) => m[1]);
    expect(names.slice(-4)).toEqual(AUDIT.map(([f]) => f));
    expect(names[names.length - 5]).toBe('zt');
  });

  it('grid gốc HOSP SysMedicine có đủ 4 cột audit đúng nhãn/thứ tự', () => {
    const grid = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicine/Index.cshtml',
    );
    let pos = -1;
    for (const [f, label] of AUDIT) {
      const i = grid.indexOf(`{ label: '${label}', name: '${f}'`);
      expect(i, f).toBeGreaterThan(pos);
      pos = i;
    }
  });

  it('backend: cả GetPaginationList + GetPaginationListdm SELECT đủ x.<audit>', () => {
    const svc = readRepo(SVC);
    const a = svc.indexOf('public IList<SysMedicineVO> GetPaginationList(');
    const b = svc.indexOf('public IList<SysMedicineVO> GetPaginationListdm(');
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThan(a);
    const seg1 = svc.slice(a, b);
    const seg2 = svc.slice(b, b + 4000);
    for (const [f] of AUDIT) {
      expect(seg1, `GetPaginationList ${f}`).toContain(`x.${f}`);
      expect(seg2, `GetPaginationListdm ${f}`).toContain(`x.${f}`);
    }
  });

  it('VO + entity xt_yp khai đủ 4 prop audit; BFF cấm creator/lastmodifier', () => {
    const vo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineVO.cs',
    );
    const ent = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineEntity.cs',
    );
    for (const [f] of AUDIT) {
      expect(vo, `VO ${f}`).toMatch(new RegExp(`public [\\w?]+ ${f} \\{`));
      expect(ent, `entity ${f}`).toMatch(new RegExp(`public [\\w?]+ ${f} \\{`));
    }
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'creatorcode'");
    expect(actions).toContain("'lastmodifiercode'");
  });

  it('flCode/badlCode/nbdlCode/zhxz/ypcd giữ nguyên, allowlist không mở', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    const drug = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(drug).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");
  });
});
