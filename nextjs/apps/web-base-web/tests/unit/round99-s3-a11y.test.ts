import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 99 slice S3 web-base-web — residual vòng 98:
 * SystemAppsClient dòng chưa đặt tên/chưa mã trùng tên
 * truy cập.
 *
 * Planning: regAppRowsState chỉ chặn trùng authId/appId
 * KHÔNG trống, nên nhiều dòng appName + appId cùng rỗng
 * cùng tồn tại hợp lệ (vòng 93/94 đã xử ô mã rỗng và chọn
 * chi tiết theo chỉ số). Nhưng các dòng đó có ô tên hiện
 * cùng "(chưa đặt tên)", nút Xem cùng tên truy cập "Xem
 * chi tiết ứng dụng (chưa đặt tên)", tiêu đề panel + nút
 * Đóng cũng giống hệt nhau — trình đọc màn hình lẫn người
 * nhìn không phân biệt được đang mở chi tiết của dòng nào,
 * dù data-testid/khóa dòng đã kèm chỉ số (vòng 94).
 * Review: không bịa tên/mã ứng dụng — phân biệt bằng vị
 * trí dòng trong danh sách gốc như OrgsClient vòng 95.
 * Dòng có tên hoặc có mã giữ nguyên nhãn/chữ hiện cũ
 * (mã không trống đã duy nhất do parser chặn trùng).
 * Chỉ sửa SystemAppsClient, giữ đích chạm 44px,
 * aria-expanded/controls, data-testid và khóa dòng.
 * Guard vòng 94 ghim nguyên văn biểu thức aria-label cũ
 * (chính nhãn trùng gây khuyết) — ngoài phạm vi slice
 * này, parent cập nhật guard khi gộp như tiền lệ vòng 95.
 * Development: test đỏ trước.
 * Testing: targeted vòng 99 + hồi quy a11y liên quan +
 * tsc. Guard quét tĩnh, không thay kiểm chứng trình đọc
 * màn hình thật (BLOCKED trong VM: không có NVDA/
 * VoiceOver/Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const systemApps = read('src/components/SystemAppsClient.tsx');
const regAppsLib = read('src/lib/reg-apps.ts');

describe('vòng 99 S3 — dòng ứng dụng chưa đặt tên/chưa mã phân biệt được', () => {
  it('parser chỉ chặn trùng mã không trống, dòng rỗng tên+mã vẫn hợp lệ (nền của khuyết)', () => {
    expect(regAppsLib).toContain('if (row.appId) {');
    expect(regAppsLib).toContain('if (seenAppIds.has(row.appId)) return null;');
    expect(systemApps).toContain("r.appName || '(chưa đặt tên)'");
  });

  it('nút Xem dòng chưa tên/chưa mã có tên truy cập kèm vị trí dòng, dòng có tên/mã giữ nhãn cũ', () => {
    expect(systemApps).toContain(
      "aria-label={r.appName || r.appId ? `Xem chi tiết ứng dụng ${r.appName || r.appId}` : `Xem chi tiết ứng dụng (chưa đặt tên) — dòng ${(apps ?? []).indexOf(r) + 1} trong danh sách ứng dụng`}",
    );
    expect(systemApps).not.toContain(
      "aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId || '(chưa đặt tên)'}`}",
    );
  });

  it('ô tên hiện của dòng chưa tên/chưa mã nêu cùng vị trí dòng cho người nhìn', () => {
    expect(systemApps).toContain(
      "{!r.appName && !r.appId ? <span> — dòng {(apps ?? []).indexOf(r) + 1} trong danh sách ứng dụng</span> : null}",
    );
  });

  it('nút Đóng + tiêu đề panel của dòng chưa tên/chưa mã nêu cùng vị trí dòng', () => {
    expect(systemApps).toContain(
      "aria-label={selected.appName || selected.appId ? `Đóng chi tiết ứng dụng ${selected.appName || selected.appId}` : `Đóng chi tiết ứng dụng (chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách ứng dụng`}",
    );
    expect(systemApps).not.toContain(
      "aria-label={`Đóng chi tiết ứng dụng ${selected.appName || selected.appId || '(chưa đặt tên)'}`}",
    );
    expect(systemApps).toContain(
      "{selected.appName || (selected.appId ? '(chưa đặt tên)' : `(chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách ứng dụng`)}",
    );
  });

  it('giữ nguyên disclosure, data-testid/khóa dòng theo chỉ số và đích chạm 44px', () => {
    expect(systemApps).toContain(
      'aria-expanded={selected !== null && selected === r}',
    );
    expect(systemApps).toContain(
      "data-testid={r.appId ? `app-detail-btn-${r.appId}` : `app-detail-btn-chua-co-ma-${(apps ?? []).indexOf(r)}`}",
    );
    expect(systemApps).toContain(
      'className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"',
    );
  });
});
