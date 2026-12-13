import { describe, expect, it } from 'vitest';
import { filterDrugUsage, type YplxFilter } from '@/lib/drug-usage-dict';
import type { DrugUsage } from '@his-next/shared-types';

/**
 * Hồi quy dashboard (dot-47, #54): trang chủ CIS trước đây lọc `?yplx=`
 * bằng code inline chỉ lọc theo `q`, bỏ qua yplx — bảng luôn hiện đủ 43 dòng
 * dù chọn tây/đông y (service gốc bỏ qua yplx khi không kèm `code`).
 * Dashboard nay gọi filterDrugUsage (mẫu BFF dot-17/dot-39). Test này khóa
 * đúng đường dây của dashboard: `?yplx=` -> yplx (number | undefined) ->
 * YplxFilter -> filterDrugUsage. Fixture = dòng THẬT đã probe live BaseAPI
 * 7001 ngày 2026-12-12 (như drug-usage-dict.test.ts).
 * Lưu ý: page.tsx là server component (requireOperator + fetch live) nên
 * không import trực tiếp trong unit test — 2 hàm dưới sao đúng code trong
 * page.tsx; đường dây thật được chứng minh bằng E2E live từng portal.
 */
function usageRow(yfCode: string, yfmc: string, py: string, yplx: string): DrugUsage {
  return { yfId: `id-${yfCode}`, yfCode, yfmc, py, px: 1, yplx, zt: '1' };
}

const REAL_USAGES: DrugUsage[] = [
  usageRow('00001', 'Sac truoc', 'XJ', '2'),
  usageRow('00002', 'Cho vao sau', 'HX', '2'),
  usageRow('00003', 'Goi sac', 'BJ', '2'),
  usageRow('1', 'Uong', 'KF', '1'),
  usageRow('2', 'Dung thuoc truc trang', 'ZCYY', '1'),
  usageRow('5', 'Dung thuoc hit', 'XRYY', '1'),
  usageRow('603', 'Dap ngoai', 'XMQYY', '2'),
  usageRow('604', 'May sac thuoc', 'FQYY', '2'),
];

/** Đúng code parse `?yplx=` trong dashboard page.tsx. */
function parseDashboardYplx(spYplx?: string): number | undefined {
  return spYplx === '1' || spYplx === '2' ? Number(spYplx) : undefined;
}

/** Đúng code chuyển đổi + gọi filter trong dashboard page.tsx. */
function dashboardFilter(rows: DrugUsage[], q: string, yplx: number | undefined): DrugUsage[] {
  const yplxFilter: YplxFilter = yplx === undefined ? '' : (String(yplx) as YplxFilter);
  return filterDrugUsage(rows, q, yplxFilter);
}

describe('dashboard page.tsx — lọc yplx (dot-47, #54, CIS)', () => {
  it('không chọn loại: hiện đủ dòng', () => {
    expect(dashboardFilter(REAL_USAGES, '', parseDashboardYplx(undefined))).toHaveLength(8);
  });

  it('yplx=1 (Thuốc tây): chỉ dòng tây y', () => {
    expect(dashboardFilter(REAL_USAGES, '', parseDashboardYplx('1')).map((r) => r.yfCode)).toEqual(['1', '2', '5']);
  });

  it('yplx=2 (Thuốc đông y): chỉ dòng đông y', () => {
    expect(dashboardFilter(REAL_USAGES, '', parseDashboardYplx('2')).map((r) => r.yfCode)).toEqual([
      '00001',
      '00002',
      '00003',
      '603',
      '604',
    ]);
  });

  it('yplx không hợp lệ: coi như không lọc', () => {
    expect(dashboardFilter(REAL_USAGES, '', parseDashboardYplx('9'))).toHaveLength(8);
    expect(dashboardFilter(REAL_USAGES, '', parseDashboardYplx('x'))).toHaveLength(8);
  });

  it('kết hợp q + yplx', () => {
    expect(dashboardFilter(REAL_USAGES, 'sac', parseDashboardYplx('2')).map((r) => r.yfCode)).toEqual([
      '00001',
      '00003',
      '604',
    ]);
    expect(dashboardFilter(REAL_USAGES, 'sac', parseDashboardYplx('1'))).toHaveLength(0);
  });
});
