import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 95 slice S3 web-base-web — residual vòng 94 ở cặp
 * song sinh OrgsClient: dòng cơ sở chưa đặt tên, không mã.
 *
 * Planning: parser orgRowsState chỉ chặn trùng organizeId
 * không trống; organizeId rỗng thật (upstream null ở dòng
 * demo) và name rỗng ('(chưa đặt tên)') đều qua, nên nhiều
 * dòng organizeId='' + name='' cùng tồn tại hợp lệ. Nhưng
 * OrgsClient khóa dòng bằng `organizeId || name` — cả hai
 * rỗng thành khóa '' trùng nhau (React tái dùng sai DOM,
 * aria-expanded/tiêu điểm của nút Xem có thể gắn nhầm
 * dòng), hai dòng trùng tên cũng trùng khóa; data-testid
 * nút Xem là hằng số mọi dòng; và tên truy cập mọi nút
 * Xem/Đóng của dòng chưa đặt tên giống hệt nhau
 * "Xem chi tiết cơ sở (chưa đặt tên)" nên trình đọc màn
 * hình không phân biệt được đang mở cơ sở nào, tiêu đề
 * panel cũng vậy.
 * Review: không bịa tên/mã (organizeId là GUID thô đã chủ
 * đích ẩn dot-1410) — phân biệt dòng chưa đặt tên bằng vị
 * trí dòng trong danh sách gốc như SystemAppsClient vòng
 * 94 phân biệt dòng rỗng mã bằng chỉ số; khóa dòng và
 * data-testid của dòng không mã kèm chỉ số. Dòng có tên
 * giữ nguyên nhãn cũ; dòng trùng tên có mã vẫn phân biệt
 * bằng khóa organizeId (tên truy cập trùng tên thật là
 * residual ghi nhận, không đổi nhãn mọi dòng).
 * Development: test đỏ trước, chỉ OrgsClient.
 * Testing: targeted vòng 95 + hồi quy a11y liên quan.
 * Guard cũ khóa nguyên văn `organizeId || r.name`
 * (dot1410), nhãn Xem cũ (round66/73) và tiền tố
 * aria-label cũ (dot3398/dot3407, kèm allowlist chuỗi
 * không dấu cho khóa `chua-co-ma` như vòng 94) mã hóa
 * chính mô hình gây lỗi — ngoài phạm vi slice này,
 * parent cập nhật guard khi gộp (một phần đã đỏ sẵn
 * từ vòng 94 trên nền). Guard quét tĩnh, không thay kiểm
 * chứng trình đọc màn hình thật (BLOCKED trong VM:
 * không có NVDA/VoiceOver/Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const orgs = read('src/components/OrgsClient.tsx');
const orgsLib = read('src/lib/orgs.ts');

describe('vòng 95 S3 — dòng cơ sở chưa đặt tên/không mã phân biệt được', () => {
  it('parser cho phép nhiều dòng organizeId rỗng + tên rỗng (nền của khuyết)', () => {
    // Chỉ trùng organizeId KHÔNG trống mới bị chặn.
    expect(orgsLib).toContain('if (!row.organizeId) continue;');
    expect(orgs).toContain("r.name || '(chưa đặt tên)'");
  });

  it('khóa dòng không còn organizeId||name (rỗng/trùng tên thành khóa trùng)', () => {
    expect(orgs).toContain(
      "getRowKey={(r: Org) => r.organizeId || `chua-co-ma-${(orgs ?? []).indexOf(r)}`}",
    );
    expect(orgs).not.toContain('getRowKey={(r: Org) => r.organizeId || r.name}');
  });

  it('nút Xem dòng chưa đặt tên có tên truy cập kèm vị trí dòng, dòng có tên giữ nhãn cũ', () => {
    expect(orgs).toContain(
      "aria-label={r.name ? `Xem chi tiết cơ sở ${r.name}` : `Xem chi tiết cơ sở (chưa đặt tên) — dòng ${(orgs ?? []).indexOf(r) + 1} trong danh sách cơ sở`}",
    );
    expect(orgs).not.toContain(
      "aria-label={`Xem chi tiết cơ sở ${r.name || '(chưa đặt tên)'}`}",
    );
  });

  it('nút Đóng + tiêu đề panel của dòng chưa đặt tên nêu cùng vị trí dòng', () => {
    expect(orgs).toContain(
      "aria-label={selected.name ? `Đóng chi tiết cơ sở ${selected.name}` : `Đóng chi tiết cơ sở (chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách cơ sở`}",
    );
    expect(orgs).toContain(
      "{selected.name || `(chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách cơ sở`}",
    );
  });

  it('data-testid nút Xem không còn hằng số trùng mọi dòng', () => {
    expect(orgs).toContain(
      "data-testid={r.organizeId ? `org-detail-btn-${r.organizeId}` : `org-detail-btn-chua-co-ma-${(orgs ?? []).indexOf(r)}`}",
    );
    expect(orgs).not.toContain('data-testid="org-detail-btn"');
  });
});
