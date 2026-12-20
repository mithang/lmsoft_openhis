import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1734 Sett residual (stacked dot-1728 0744dc460, base V2.2 544f734ca;
 * chưa có verify dot-1728 nên không fix-forward).
 * Residual chắc chắn còn sót:
 * 1) DeptWaitingBoard: BFF cap rows=50, total>50 thì số ca theo khoa chỉ
 *    gom từ 50 dòng đầu mà không ghi rõ (tổng lệch số theo khoa âm thầm);
 *    lỗi tải chỉ xóa depts, tổng cũ vẫn hiện cạnh panel lỗi. Nay ghi rõ
 *    banner cắt dữ liệu + lỗi thì xóa cả total/fetchedCount.
 * 2) WaitingRoomNotices: bấm "Tin tiếp theo" không reset interval xoay nên
 *    tin mới có thể bị đổi tự động chỉ sau ~1 giây. Nay rotateKey reset mốc.
 * Không quyết: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1734 DeptWaitingBoard cắt 50 dòng phải ghi rõ', () => {
  const s = src('src/components/DeptWaitingBoard.tsx');

  it('lưu fetchedCount từ list thật, banner khi total > fetchedCount', () => {
    expect(s).toContain('const [fetchedCount, setFetchedCount] = useState<number | null>(null);');
    expect(s).toContain('setFetchedCount(list.length);');
    expect(s).toContain('total !== null && fetchedCount !== null && total > fetchedCount');
    expect(s).toContain('data-testid="dept-waiting-truncated"');
    expect(s).toContain('chỉ gom được {fetchedCount} ca đầu tiên');
  });

  it('lỗi tải xóa cả total/fetchedCount, không giữ tổng cũ cạnh panel lỗi', () => {
    expect(s.match(/setTotal\(null\);/g)).toHaveLength(2);
    expect(s.match(/setFetchedCount\(null\);/g)).toHaveLength(2);
    expect(s).toContain("rows: '50'");
    expect(s).toContain('setTotal(bffCount(bffObject(data.pagination)?.records, list.length));'); // dot-1801
  });
});

describe('dot-1734 WaitingRoomNotices chuyển tay reset mốc xoay', () => {
  const s = src('src/components/WaitingRoomNotices.tsx');

  it('rotateKey trong deps interval, nút Tin tiếp theo tăng rotateKey', () => {
    expect(s).toContain('const [rotateKey, setRotateKey] = useState(0);');
    expect(s).toContain('}, [total, rotateKey]);');
    const btn = s.slice(s.indexOf('data-testid="waiting-room-next-notice"') - 400, s.indexOf('data-testid="waiting-room-next-notice"'));
    expect(btn).toContain('setIndex((i) => nextNoticeIndex(i, total));');
    expect(btn).toContain('setRotateKey((k) => k + 1);');
    expect(s).toContain('window.clearInterval(id)');
    expect(s).toContain('NOTICE_ROTATE_MS');
  });
});
