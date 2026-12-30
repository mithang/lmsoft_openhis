import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { normalizeRows } from '@/components/BaseCrudClient';
import { pageClientRows } from '@/lib/client-paging';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

/**
 * Vòng 26 S2 — bật clientPaging cho lưới phẳng còn thiếu (residual
 * vòng 25 S2, docs/round25-s2-pagination-api.md mục 3): 9 trang dùng
 * action trả toàn bộ danh sách, bỏ qua page/rows, nhưng chưa bật cờ
 * nên mọi trang hiện cùng toàn bộ hàng trong khi thanh phân trang
 * hứa 20 dòng/trang. Không đổi hợp đồng API/backend; lưới cây giữ
 * toàn bộ cây (không cắt phẳng), lưới phân trang máy chủ không bật
 * cờ (tránh cắt hai lần).
 */

// 9 trang phẳng bổ sung cờ ở vòng này: trang -> listAction gốc.
const newlyPagedPages: Record<string, string> = {
  'src/app/co-so/ung-dung/page.tsx': 'Application_GetGridJson',
  'src/app/ung-dung/page.tsx': 'Application_GetGridJson',
  'src/app/ung-dung/co-so/page.tsx': 'Application_GetGridJson',
  'src/app/phuc-hoi/khoan-thu/page.tsx':
    'RehabChargeItem_GetRehabChargeItemList',
  'src/app/phuc-hoi/phan-loai-phi/page.tsx':
    'RehabChargeClassification_GetRehabChargeClassificationList',
  'src/app/du-lieu-co-ban/chuc-vu/page.tsx': 'Duty_GetGridJson',
  'src/app/du-lieu-co-ban/ma-loi/page.tsx': 'ItemsData_GetGridJson',
  'src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx':
    'ItemsData_GetGridJson',
  'src/app/du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx':
    'ItemsData_GetGridJson',
};

// Phân loại 24 listAction theo bằng chứng vòng 25 S2.
const flatFullListActions = new Set([
  'Application_GetGridJson',
  'Duty_GetGridJson',
  'ItemsData_GetGridJson',
  'SysGlobalConfig_GetGridJson',
  'SysMedicineStorageIOMode_GetGridJson',
  'SysMedicineUnit_GetGridJson',
  'SysNation_GetGridJson',
  'SysNationality_GetGridJson',
  'RehabChargeClassification_GetRehabChargeClassificationList',
  'RehabChargeItem_GetRehabChargeItemList',
]);
const treeFullListActions = new Set([
  'Organize_GetTreeGridJson',
  'Department_GetTreeGridJson',
  'ChargeCategory_GetTreeGridJson',
  // Loại từ điển đã bật cờ từ vòng 16; giữ nguyên, không gỡ ở vòng này.
  'ItemsType_GetTreeGridJson',
]);
const serverPagedActions = new Set([
  'SysDiagnosis_GetGridJson',
  'SysTCMSyndrome_GetGridJson',
  'SysMedicineClassification_GetGridJson',
  'SysMedicineFormulation_GetGridJson',
  'SysMedicineUsage_GetGridJson',
  'Ward_GetGridJson',
  'User_GetGridJson',
  'SysMedicine_GetGridJson',
  'SysChargeItem_GetGridJson',
]);

function allPageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return allPageFiles(full);
    return entry.name === 'page.tsx' ? [full] : [];
  });
}

describe('vòng 26 S2 — sửa: 9 lưới phẳng còn thiếu bật clientPaging', () => {
  for (const [page, action] of Object.entries(newlyPagedPages)) {
    it(`${page}: clientPaging: true cạnh ${action}`, () => {
      const source = readApp(page);
      expect(source).toContain(`listAction: '${action}'`);
      expect(source).toContain('clientPaging: true');
    });
  }

  it('kiểm kê toàn app: lưới phẳng trả toàn bộ đều bật cờ, máy chủ/cây không cắt đôi', () => {
    const configs: { page: string; action: string; paged: boolean }[] = [];
    for (const file of allPageFiles(join(appRoot, 'src/app'))) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/listAction: '([^']+)'/g)) {
        configs.push({
          page: relative(appRoot, file),
          action: match[1],
          paged: source.includes('clientPaging: true'),
        });
      }
    }
    expect(configs).toHaveLength(30);
    for (const { page, action, paged } of configs) {
      if (flatFullListActions.has(action)) {
        expect(paged, `${page} (${action}) phải bật clientPaging`).toBe(true);
      } else if (serverPagedActions.has(action)) {
        expect(paged, `${page} (${action}) phân trang máy chủ`).toBe(false);
      } else if (treeFullListActions.has(action)) {
        // Lưới cây giữ toàn bộ cây; chỉ sys-items có cờ từ vòng 16.
        expect(paged, `${page} (${action}) lưới cây`).toBe(
          page === 'src/app/du-lieu-co-ban/sys-items/page.tsx',
        );
      } else {
        throw new Error(`listAction chưa phân loại: ${action} ở ${page}`);
      }
    }
    expect(configs.filter((c) => c.paged)).toHaveLength(17);
  });
});

describe('vòng 26 S2 — cắt trang đúng: pager khớp tổng, 0 trùng/thiếu hàng', () => {
  it.each([0, 1, 19, 20, 21, 45, 100])(
    'tổng %i hàng: hợp các trang = toàn bộ, không trùng, tổng giữ nguyên',
    (total) => {
      // Hàng mô phỏng chỉ khóa lát trang, không phải số liệu thật.
      const simulated = Array.from({ length: total }, (_, i) => ({
        Id: `dong-${i + 1}`,
      }));
      const norm = normalizeRows({
        rows: simulated,
        total,
        page: 1,
        records: total,
      });
      expect(norm?.total).toBe(total);
      const totalPages = Math.max(1, Math.ceil(total / 20));
      const seen: string[] = [];
      for (let page = 1; page <= totalPages; page += 1) {
        const view = pageClientRows(norm!.rows, page, 20);
        expect(view.total).toBe(total);
        expect(view.rows.length).toBe(
          Math.min(20, Math.max(0, total - (page - 1) * 20)),
        );
        seen.push(...view.rows.map((row) => String(row.Id)));
      }
      expect(seen).toEqual(simulated.map((row) => row.Id));
      expect(new Set(seen).size).toBe(total);
      // Trang vượt cuối rỗng trung thực, tổng vẫn khớp thanh phân trang.
      const beyond = pageClientRows(norm!.rows, totalPages + 1, 20);
      expect(beyond.rows).toEqual([]);
      expect(beyond.total).toBe(total);
    },
  );

  it('BaseCrudClient cắt lát khi cờ bật, nút phân trang đích bấm ≥44px', () => {
    const crud = readApp('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('config.clientPaging');
    expect(crud).toContain('pageClientRows(norm.rows, p, pageSize)');
    expect(crud).toContain('Tổng {total.toLocaleString');
    // Nút Trang trước/Trang sau dùng lớp nút phụ min-h/min-w 44px.
    expect(crud).toContain('min-h-[44px] min-w-[44px]');
    expect(crud).toContain('Trang trước');
    expect(crud).toContain('Trang sau');
  });
});
