import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';

/**
 * dot-1685 — backend ChargeCategory scope "*" bỏ qua zt (residual
 * dot-1678 ghi rõ; verify dot-1678 CONDITIONAL về test dot1626
 * đã fix-forward ở dot-1691, comment stale này sửa ở dot-1699): Index gốc luôn post
 * zt=$("#yxzt").val() (mặc định '1' Hiệu lực) bất kể organizeId,
 * FE dot-1678 gửi zt default '1', nhánh tổ chức lọc thật qua
 * SysChargeCategoryRepo.GetList(orgId, zt) (zt rỗng = tất cả),
 * entity base có zt (GetValidList lọc a.zt=="1") — nhưng nhánh
 * org=="*" của API gọi GetList(org) nên hiện cả bản ghi vô hiệu.
 * Sửa read-only: overload GetList(orgId, zt) ở base repo/interface
 * sao đúng logic nhánh tổ chức, API "*" truyền P(r,"zt"); giữ
 * GetList(orgId) cũ cho web .NET gốc. Không mở
 * flCode/badlCode/nbdlCode/isKss/kssId.
 */
describe('dot-1685 ChargeCategory scope * lọc zt như nhánh tổ chức', () => {
  it('provenance: Index gốc post zt, FE default 1, entity base có zt', () => {
    const idx = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/ChargeCategory/Index.cshtml',
    );
    expect(idx.match(/zt: \$\("#yxzt"\)\.val\(\)/g)).toHaveLength(2);
    expect(idx).toContain('<option value="1" selected="selected">Hiệu lực</option>');
    const fe = read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx');
    expect(fe).toContain("searchFields: [{ name: 'zt'");
    expect(fe).toContain("defaultValue: '1'");
    for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(fe).not.toContain(`name: '${blocked}'`);
    }
    const entity = readRepo(
      `${infra}Domain/Entity/Settlement/SysChargeCategoryBaseEntity.cs`,
    );
    expect(entity).toContain('public string zt { get; set; }');
  });

  it('API cả hai nhánh truyền zt, không còn GetList(org) bỏ zt', () => {
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    expect(api).toContain('Svc<ISysChargeCategoryRepo>().GetList(org, P(r, "zt"))');
    expect(api).toContain('Svc<ISysChargeCategoryBaseRepo>().GetList(org, P(r, "zt"))');
    expect(api).not.toContain('GetList(org).ToList()');
  });

  it('base repo overload lọc zt khi có, rỗng = tất cả, giữ overload cũ', () => {
    const iface = readRepo(
      `${infra}Domain/IRepository/Settlement/ISysChargeCategoryBaseRepo.cs`,
    );
    expect(iface).toContain('IList<SysChargeCategoryBaseEntity> GetList(string orgId);');
    expect(iface).toContain(
      'IList<SysChargeCategoryBaseEntity> GetList(string orgId, string zt);',
    );
    const baseRepo = readRepo(
      `${infra}Repository/Settlement/SysChargeCategoryBaseRepo.cs`,
    );
    expect(baseRepo).toContain('public IList<SysChargeCategoryBaseEntity> GetList(string orgId)');
    const overload = baseRepo.slice(
      baseRepo.indexOf('GetList(string orgId, string zt)'),
    );
    expect(overload).toContain('Where(a => a.OrganizeId == orgId)');
    expect(overload).toContain('if (!string.IsNullOrEmpty(zt))');
    expect(overload).toContain('query = query.Where(a => a.zt == zt);');
    expect(overload).toContain('OrderByDescending(a => a.CreateTime)');
    // Logic nhánh tổ chức gốc để đối chiếu (cùng ngữ nghĩa zt rỗng).
    const orgRepo = readRepo(
      `${infra}Repository/Settlement/SysChargeCategoryRepo.cs`,
    );
    expect(orgRepo).toContain('GetList(string orgId,string zt)');
    expect(orgRepo).toContain('query = query.Where(a => a.zt == zt);');
  });
});
