import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1747 Sett residual (stacked dot-1739 9041e58a8, base V2.2 544f734ca;
 * chưa có verify dot-1739, verify dot-1734 CONDITIONAL PASS không
 * fix-forward code/test mới, điều kiện parent heavy/merge chain/guard
 * 1302 sau Sett).
 * Residual chắc chắn còn sót:
 * 1) Banner snapshot ngoại tuyến treo sau khi máy chủ trả lời lỗi:
 *    QueueBoard/OpsDashboard đang hiện snapshot (mất mạng) mà chu kỳ sau
 *    BFF trả ok:false (rows bị xóa) hoặc tươi một phần thì banner vẫn ghi
 *    "ngoại tuyến — hiển thị dữ liệu đã tải trước đó" cạnh panel lỗi/dữ
 *    liệu tươi. Nay mọi đường không còn hiện snapshot đều tắt banner;
 *    snapshot chỉ quay lại ở nhánh catch mất mạng (restoreSnapshot).
 * 2) "Cập nhật lần cuối" đóng dấu vô điều kiện ở OpsDashboard (cả hai
 *    nguồn lỗi vẫn ghi giờ mới) và AdminOpsDashboard (8 nguồn lỗi vẫn
 *    ghi giờ mới). Nay chỉ đóng dấu khi tải đủ mọi nguồn chính, lỗi một
 *    phần/toàn bộ giữ mốc lần đủ gần nhất.
 * Không quyết: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1747 banner snapshot tắt khi không còn hiện snapshot', () => {
  it('QueueBoard: BFF lỗi và catch không khôi phục được đều tắt banner', () => {
    const s = src('src/components/QueueBoard.tsx');
    const bffError = s.slice(
      s.indexOf('KHÔNG dùng snapshot'),
      s.indexOf('const list = bffObjectRows<QueueRow>(data.list)') // dot-1801 fix-forward dot-1796,
    );
    expect(bffError.length).toBeGreaterThan(0);
    expect(bffError).toContain('setRows(null);');
    expect(bffError).toContain('setShowingSnapshot(false);');
    expect(bffError).toContain('setSnapshotAt(null);');
    const noSnap = s.slice(s.indexOf('if (!restoreSnapshot()) {'));
    expect(noSnap).toContain('setShowingSnapshot(false);');
    expect(noSnap).toContain('setSnapshotAt(null);');
    // Đường khôi phục snapshot khi mất mạng giữ nguyên.
    expect(s).toContain('setShowingSnapshot(true);');
    expect(s).toContain('data-testid="queue-offline-banner"');
  });

  it('OpsDashboard: pha 1 có trả lời là tắt banner, catch không snapshot cũng tắt', () => {
    const s = src('src/components/OpsDashboard.tsx');
    const phase1 = s.slice(
      s.indexOf('pha 1 đã có câu trả lời'),
      s.indexOf('pha 2: reg-record'),
    );
    expect(phase1.length).toBeGreaterThan(0);
    expect(phase1).toContain('setShowingSnapshot(false);');
    expect(phase1).toContain('setSnapshotAt(null);');
    const noSnap = s.slice(s.indexOf('if (!restoreSnapshot()) {'));
    expect(noSnap).toContain('setShowingSnapshot(false);');
    expect(noSnap).toContain('setSnapshotAt(null);');
    expect(s).toContain('setShowingSnapshot(true);');
    expect(s).toContain('data-testid="ops-offline-banner"');
  });
});

describe('dot-1747 "Cập nhật lần cuối" chỉ khi tải đủ', () => {
  it('OpsDashboard: chỉ đóng dấu khi cả hai nguồn chính tải tươi', () => {
    const s = src('src/components/OpsDashboard.tsx');
    expect(s).toContain('if (loadedOpd && loadedInh) setLastUpdated(new Date());');
    expect(s.match(/setLastUpdated\(new Date\(\)\)/g)).toHaveLength(1);
    expect(s).toContain('Cập nhật lần cuối:');
  });

  it('AdminOpsDashboard: chỉ đóng dấu khi không nguồn nào lỗi', () => {
    const s = src('src/components/AdminOpsDashboard.tsx');
    expect(s).toContain('if (nextErrors.length === 0) setLastUpdated(new Date());');
    expect(s.match(/setLastUpdated\(new Date\(\)\)/g)).toHaveLength(1);
    expect(s).toContain('Cập nhật lần cuối:');
  });
});
