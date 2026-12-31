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
 * Vòng 21 S1 — defect phân trang đơn vị thuốc (LC-040/LC-042).
 *
 * Live vòng 20: API trang 1 và trang 2 đều trả 87/87 hàng giống hệt,
 * giao diện hiện cả 87 hàng trong khi thanh phân trang ghi 1/5.
 * Nguyên nhân gốc: controller gốc SysMedicineUnit.GetGridJson chỉ
 * nhận keyword (không nhận Pagination) và repo GetList trả toàn bộ
 * danh sách khớp keyword — backend bỏ qua page/rows đúng như gốc,
 * BFF gói mảng thành records = số dòng thật. Trang Next.js chưa bật
 * clientPaging nên BaseCrudClient hiện nguyên 87 hàng mỗi trang.
 * Sửa tối thiểu đúng mẫu vòng 16 S3/vòng 17 S3: bật clientPaging để
 * cắt lát 20 hàng/trang phía trình duyệt, tổng giữ 87, không đổi
 * backend/BFF/nghiệp vụ ghi.
 */
const page = readApp('src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx');
const controller = readRepo(
  'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/PharmacyDrugStorage/SysMedicineUnitController.cs',
);
const repo = readRepo(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineUnitRepo.cs',
);
const crud = readApp('src/components/BaseCrudClient.tsx');

describe('vòng 21 S1 — nguyên nhân: lưới gốc trả toàn bộ, không phân trang máy chủ', () => {
  it('controller gốc GetGridJson chỉ nhận keyword, không nhận Pagination', () => {
    expect(controller).toContain('public IActionResult GetGridJson(string keyword)');
    expect(controller).not.toContain('Pagination');
    expect(controller).toContain('_SysMedicineUnitRepo.GetList(keyword)');
  });

  it('repo GetList trả toàn bộ hàng khớp keyword, không QueryWithPage', () => {
    expect(repo).toContain('public IList<SysMedicineUnitEntity> GetList(string keyword = null)');
    expect(repo).toContain('select * from xt_ypdw');
    expect(repo).not.toContain('QueryWithPage');
  });
});

describe('vòng 21 S1 — sửa: trang đơn vị thuốc bật clientPaging', () => {
  it('config khai clientPaging: true cạnh listAction gốc', () => {
    expect(page).toContain("listAction: 'SysMedicineUnit_GetGridJson'");
    expect(page).toContain('clientPaging: true');
  });

  it('BaseCrudClient cắt lát khi cờ bật, lưới máy chủ giữ nguyên', () => {
    expect(crud).toContain('config.clientPaging');
    expect(crud).toContain('pageClientRows(norm.rows, p, pageSize)');
  });

  it('87 hàng: trang 1 có 20, trang 2 bắt đầu hàng 21, trang 5 có 7, tổng 87', () => {
    // Mô phỏng payload BFF gói từ mảng 87 hàng backend trả nguyên vẹn
    // (records = 87) như live vòng 20, qua đúng normalizeRows của UI.
    const rows = Array.from({ length: 87 }, (_, i) => ({ ypdwId: i + 1 }));
    const norm = normalizeRows({ rows, total: 87, page: 1, records: 87 });
    expect(norm).not.toBeNull();
    const all = norm as { rows: { ypdwId: number }[]; total: number };
    expect(all.total).toBe(87);

    const p1 = pageClientRows(all.rows, 1, 20);
    const p2 = pageClientRows(all.rows, 2, 20);
    const p5 = pageClientRows(all.rows, 5, 20);
    expect(p1.rows).toHaveLength(20);
    expect(p1.rows[0].ypdwId).toBe(1);
    expect(p2.rows).toHaveLength(20);
    expect(p2.rows[0].ypdwId).toBe(21);
    expect(p5.rows).toHaveLength(7);
    expect(p5.rows[0].ypdwId).toBe(81);
    for (const p of [p1, p2, p5]) expect(p.total).toBe(87);
    // Hai trang liên tiếp không trùng hàng (defect cũ: giống hệt nhau).
    const ids1 = new Set(p1.rows.map((r) => r.ypdwId));
    expect(p2.rows.some((r) => ids1.has(r.ypdwId))).toBe(false);
    // Trang vượt cuối rỗng trung thực, không lùi trang lặng lẽ.
    expect(pageClientRows(all.rows, 6, 20).rows).toEqual([]);
  });
});
