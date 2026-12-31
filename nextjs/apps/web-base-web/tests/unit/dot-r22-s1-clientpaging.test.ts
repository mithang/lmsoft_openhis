import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { normalizeRows } from '@/components/BaseCrudClient';
import { pageClientRows } from '@/lib/client-paging';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

/**
 * Vòng 22 S1 — clientPaging cho họ lưới LC-067/075/077/080/082.
 *
 * Defect vòng 21 (cùng họ với LC-040/LC-042 đơn vị thuốc đã sửa):
 * lưới quản trị vị trí (Duty, LC-067), quốc tịch (SysNationality,
 * LC-075/LC-077) và dân tộc (SysNation, LC-080/LC-082) — API
 * GetGridJson gốc chỉ nhận keyword, repo GetList trả toàn bộ hàng
 * khớp từ khóa, backend bỏ qua page/rows đúng như gốc, BFF gói mảng
 * thành records = số dòng thật. Trang Next.js chưa bật clientPaging
 * nên BaseCrudClient hiện nguyên toàn bộ danh sách ở mọi trang trong
 * khi thanh phân trang hứa 20 hàng/trang.
 * Sửa tối thiểu đúng mẫu vòng 21 S1 (LC-040/042), vòng 16 S3 và
 * vòng 17 S3: bật clientPaging để cắt lát 20 hàng/trang phía trình
 * duyệt, tổng giữ số dòng thật, không đổi backend/BFF/nghiệp vụ ghi.
 * Phần đọc CatalogClient phía trên trang quốc tịch/dân tộc đã tự cắt
 * lát 10 hàng/trang nên giữ nguyên, không đụng.
 */
const grids = [
  {
    lc: 'LC-067',
    name: 'vị trí hệ thống (Duty)',
    page: 'src/app/du-lieu-co-ban/vi-tri/page.tsx',
    listAction: 'Duty_GetGridJson',
    controller:
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/DutyController.cs',
    repoCall: '_sysDutyRepo.GetList(keyword)',
    repo: 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysDutyRepo.cs',
    repoSignature: 'public IList<SysDutyEntity> GetList(string keyword)',
    repoSql: 'select * from Sys_Duty(nolock) where 1 = 1',
    idField: 'Id',
    simulatedTotal: 45,
  },
  {
    lc: 'LC-075/LC-077',
    name: 'quốc tịch (SysNationality)',
    page: 'src/app/du-lieu-co-ban/quoc-tich/page.tsx',
    listAction: 'SysNationality_GetGridJson',
    controller:
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/SysNationalityController.cs',
    repoCall: '_sysNationalityRepo.GetList(keyword)',
    repo: 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysNationalityRepo.cs',
    repoSignature:
      'public IList<SysNationalityEntity> GetList(string keyword)',
    repoSql: 'select * from xt_gj(nolock) where 1 = 1',
    idField: 'gjId',
    simulatedTotal: 63,
  },
  {
    lc: 'LC-080/LC-082',
    name: 'dân tộc (SysNation)',
    page: 'src/app/du-lieu-co-ban/dan-toc/page.tsx',
    listAction: 'SysNation_GetGridJson',
    controller:
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/SysNationController.cs',
    repoCall: '_sysNationRepo.GetList(keyword)',
    repo: 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysNationRepo.cs',
    repoSignature: 'public IList<SysNationEntity> GetList(string keyword)',
    repoSql: 'select * from xt_mz(nolock) where 1 = 1',
    idField: 'mzId',
    simulatedTotal: 38,
  },
] as const;

const crud = readApp('src/components/BaseCrudClient.tsx');

describe('vòng 22 S1 — nguyên nhân: ba lưới gốc trả toàn bộ, không phân trang máy chủ', () => {
  for (const grid of grids) {
    it(`${grid.lc} ${grid.name}: controller GetGridJson chỉ nhận keyword, không nhận Pagination`, () => {
      const controller = readRepo(grid.controller);
      expect(controller).toContain(
        'public IActionResult GetGridJson(string keyword)',
      );
      expect(controller).not.toContain('Pagination');
      expect(controller).toContain(grid.repoCall);
    });

    it(`${grid.lc} ${grid.name}: repo GetList trả toàn bộ hàng khớp keyword, không QueryWithPage`, () => {
      const repo = readRepo(grid.repo);
      expect(repo).toContain(grid.repoSignature);
      expect(repo).toContain(grid.repoSql);
      expect(repo).not.toContain('QueryWithPage');
      expect(repo).not.toContain('Pagination');
    });
  }
});

describe('vòng 22 S1 — sửa: ba trang bật clientPaging đúng mẫu LC-040/042', () => {
  for (const grid of grids) {
    it(`${grid.lc} ${grid.name}: config khai clientPaging: true cạnh listAction gốc`, () => {
      const page = readApp(grid.page);
      expect(page).toContain(`listAction: '${grid.listAction}'`);
      expect(page).toContain(`idField: '${grid.idField}'`);
      expect(page).toContain('clientPaging: true');
    });
  }

  it('BaseCrudClient cắt lát khi cờ bật, lưới máy chủ giữ nguyên', () => {
    expect(crud).toContain('config.clientPaging');
    expect(crud).toContain('pageClientRows(norm.rows, p, pageSize)');
  });

  it('phần đọc CatalogClient quốc tịch/dân tộc giữ nguyên (đã tự cắt lát)', () => {
    for (const slug of ['quoc-tich', 'dan-toc']) {
      const page = readApp(`src/app/du-lieu-co-ban/${slug}/page.tsx`);
      expect(page).toContain('<CatalogClient');
      expect(page).toContain(`slug="${slug}"`);
    }
    const catalog = readApp('src/app/du-lieu-co-ban/CatalogClient.tsx');
    expect(catalog).toContain(
      'filtered.slice((safePage - 1) * pageSize, safePage * pageSize)',
    );
  });

  for (const grid of grids) {
    it(`${grid.lc} ${grid.name}: lát trang đúng với ${grid.simulatedTotal} hàng mô phỏng payload BFF`, () => {
      // Mô phỏng payload BFF gói từ mảng backend trả nguyên vẹn
      // (records = tổng thật), qua đúng normalizeRows của UI. Số hàng
      // mô phỏng chỉ để khóa lát trang, không phải số liệu thật.
      const total = grid.simulatedTotal;
      const rows = Array.from({ length: total }, (_, i) => ({
        [grid.idField]: i + 1,
      }));
      const norm = normalizeRows({ rows, total, page: 1, records: total });
      expect(norm).not.toBeNull();
      const all = norm as {
        rows: Record<string, number>[];
        total: number;
      };
      expect(all.total).toBe(total);
      expect(all.rows).toHaveLength(total);

      const lastPage = Math.ceil(total / 20);
      const p1 = pageClientRows(all.rows, 1, 20);
      const p2 = pageClientRows(all.rows, 2, 20);
      const pLast = pageClientRows(all.rows, lastPage, 20);
      expect(p1.rows).toHaveLength(20);
      expect(p1.rows[0][grid.idField]).toBe(1);
      expect(p2.rows[0][grid.idField]).toBe(21);
      expect(pLast.rows).toHaveLength(total - (lastPage - 1) * 20);
      expect(pLast.rows[0][grid.idField]).toBe((lastPage - 1) * 20 + 1);
      for (const p of [p1, p2, pLast]) expect(p.total).toBe(total);
      // Hai trang liên tiếp không trùng hàng (defect cũ: giống hệt nhau).
      const ids1 = new Set(p1.rows.map((r) => r[grid.idField]));
      expect(p2.rows.some((r) => ids1.has(r[grid.idField]))).toBe(false);
      // Trang vượt cuối rỗng trung thực, không lùi trang lặng lẽ.
      expect(pageClientRows(all.rows, lastPage + 1, 20).rows).toEqual([]);
    });
  }
});
