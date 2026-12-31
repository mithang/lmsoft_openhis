import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 94 slice S3 web-base-web — residual vòng 93: nút Xem
 * của dòng appId rỗng trong SystemAppsClient không mở panel.
 *
 * Planning: parser regAppRowsState cho phép appId rỗng (vòng
 * 93 đã thêm sr-only "Chưa có mã ứng dụng" ở ô bảng/chi
 * tiết), nhưng chọn chi tiết khóa theo appId: bấm Xem đặt
 * selectedId='' rồi `selectedId ? find(...) : null` coi ''
 * là chưa chọn nên panel không bao giờ mở, trong khi nút
 * vẫn hứa disclosure (aria-expanded/aria-controls). Nhiều
 * dòng appId rỗng còn trùng khóa chọn/data-testid/khóa
 * dòng, và tên truy cập nút Xem/Đóng trống khi cả appName
 * lẫn appId đều rỗng.
 * Review: chi tiết dòng (tên/loại/tên miền/địa chỉ máy chủ)
 * có thật độc lập với appId nên mở panel trung thực thay
 * vì vô hiệu hóa nút; chọn theo chỉ số dòng như OrgsClient
 * (cặp song sinh, OrganizeId=null) — dòng rỗng mã mở/đóng
 * hai chiều, mỗi dòng rỗng một panel đúng dòng đó, chỉ
 * nút của dòng đang mở mới aria-expanded=true. Tên truy
 * cập lùi về "(chưa đặt tên)" như cột tên; data-testid và
 * khóa dòng của dòng rỗng mã kèm chỉ số để không trùng.
 * Development: test đỏ trước, chỉ SystemAppsClient.
 * Testing: targeted vòng 94 + hồi quy a11y liên quan +
 * tsc nếu RAM đủ. Guard cũ khóa nguyên văn biểu thức
 * selectedId===r.appId (round13/20/40/66/73, dot1410,
 * dot3398) mã hóa chính mô hình khóa-theo-appId gây lỗi —
 * ngoài phạm vi slice này, parent cập nhật guard khi gộp.
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn
 * hình thật (BLOCKED trong VM: không có
 * NVDA/VoiceOver/Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const systemApps = read('src/components/SystemAppsClient.tsx');

describe('vòng 94 S3 — nút Xem dòng appId rỗng mở panel trung thực', () => {
  it('chọn chi tiết theo chỉ số dòng như OrgsClient, không khóa theo appId', () => {
    expect(systemApps).toContain(
      'const [selectedIdx, setSelectedIdx] = useState<number | null>(null);',
    );
    expect(systemApps).toContain(
      'const selected = selectedIdx !== null ? (apps ?? [])[selectedIdx] ?? null : null;',
    );
    // Mô hình cũ: '' bị coi là chưa chọn, panel không mở.
    expect(systemApps).not.toContain('selectedId ? (apps ?? []).find');
    expect(systemApps).not.toContain('selectedId === r.appId');
  });

  it('bấm Xem dòng rỗng mã mở panel, bấm lại đóng, chỉ dòng đang mở expanded', () => {
    expect(systemApps).toContain(
      'onClick={(e) => { detailTriggerRef.current = e.currentTarget; const idx = (apps ?? []).indexOf(r); setSelectedIdx((prev) => (prev === idx ? null : idx)); }}',
    );
    expect(systemApps).toContain(
      'aria-expanded={selected !== null && selected === r}',
    );
    expect(systemApps).toContain(
      "aria-controls={selected !== null && selected === r ? 'app-detail-panel' : undefined}",
    );
    // Đóng từ panel cũng xóa chỉ số chọn, trả tiêu điểm như cũ.
    expect(systemApps).toContain('setSelectedIdx(null);');
  });

  it('tên truy cập nút Xem/Đóng không trống khi cả tên lẫn mã đều rỗng', () => {
    expect(systemApps).toContain(
      "aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId || '(chưa đặt tên)'}`}",
    );
    expect(systemApps).toContain(
      "aria-label={`Đóng chi tiết ứng dụng ${selected.appName || selected.appId || '(chưa đặt tên)'}`}",
    );
  });

  it('dòng rỗng mã không trùng data-testid/khóa dòng với dòng rỗng khác', () => {
    expect(systemApps).toContain(
      "data-testid={r.appId ? `app-detail-btn-${r.appId}` : `app-detail-btn-chua-co-ma-${(apps ?? []).indexOf(r)}`}",
    );
    expect(systemApps).toContain(
      "getRowKey={(r: RegApp) => r.appId || r.authId || `chua-co-ma-${(apps ?? []).indexOf(r)}`}",
    );
  });

  it('panel vẫn nêu rõ mã rỗng bằng sr-only vòng 93, không bịa mã', () => {
    expect(systemApps).toContain(
      "{!selected.appId ? <><span aria-hidden=\"true\">—</span><span className=\"sr-only\">Chưa có mã ứng dụng</span></> : null}",
    );
  });
});
