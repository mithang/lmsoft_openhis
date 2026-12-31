import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 66 slice S3 web-base-web — a11y OrgsClient +
 * SystemAppsClient, họ lỗi nút mở/đóng chi tiết (disclosure):
 * nút "Xem" mỗi dòng khai aria-expanded/aria-controls tới panel
 * chi tiết phía dưới bảng, nhưng bấm lại chính dòng đang mở
 * không đóng được panel (handler luôn đặt lại cùng một dòng),
 * nên aria-expanded=true hứa hẹn trạng thái hai chiều mà thao
 * tác thật không có — người dùng bàn phím/trình đọc màn hình
 * phải đi tiếp xuống panel mới đóng được bằng nút "Đóng chi
 * tiết". Nay bấm lại dòng đang mở thì đóng panel, tiêu điểm ở
 * nguyên nút Xem (nút không bị gỡ), aria-expanded về false và
 * aria-controls gỡ theo; nút Đóng trong panel giữ nguyên cách
 * trả tiêu điểm về nút Xem (vòng 20 S4).
 *
 * Cùng hai tệp, mọi viền tiêu điểm màu tác giả #003087 (nút thử
 * tải lại, ô tìm kiếm, nút xóa từ khóa, vùng bảng cuộn ngang,
 * nút Xem/Đóng và hộp đang tải nhận tiêu điểm chương trình)
 * chưa có Highlight hệ thống ở forced-colors như vòng 64/65 S3
 * đã ép cho BaseCrudClient/ClientsDataPanel — nay ép đủ.
 *
 * Lưu ý trung thực: SystemAppsClient đang gắn thật ở trang
 * /ung-dung; OrgsClient hiện không trang nào gắn (trang /co-so
 * dùng TopOrgsClient) — sửa cùng mẫu để không tái sinh khuyết
 * khi gắn lại, không tính là lỗi đang hiển thị trên web thật.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const orgs = read('src/components/OrgsClient.tsx');
const apps = read('src/components/SystemAppsClient.tsx');
const both: Array<[string, string]> = [
  ['OrgsClient', orgs],
  ['SystemAppsClient', apps],
];

/** Mọi dòng khai viền tiêu điểm màu tác giả phải kèm Highlight. */
function focusOutlineLinesWithoutHighlight(src: string): string[] {
  return src
    .split('\n')
    .filter(
      (line) =>
        /focus(?:-visible)?:outline-\[#003087\]/.test(line) &&
        !line.includes('forced-colors:'),
    )
    .map((line) => line.trim().slice(0, 120));
}

describe('vòng 66 S3 — nút Xem đóng/mở hai chiều đúng aria-expanded', () => {
  it('OrgsClient: bấm lại dòng đang mở thì đóng, dòng khác thì chuyển panel', () => {
    expect(orgs).toContain(
      'const idx = (orgs ?? []).indexOf(r); setSelectedIdx((prev) => (prev === idx ? null : idx));',
    );
    expect(orgs).toContain('aria-expanded={selected !== null && selected === r}');
    expect(orgs).toContain(
      "aria-controls={selected !== null && selected === r ? 'org-detail-panel' : undefined}",
    );
    expect(orgs).toContain('id="org-detail-panel"');
  });

  it('SystemAppsClient: bấm lại dòng đang mở thì đóng, dòng khác thì chuyển panel', () => {
    expect(apps).toContain(
      'setSelectedId((prev) => (prev === r.appId ? null : r.appId));',
    );
    expect(apps).toContain('aria-expanded={selectedId === r.appId}');
    expect(apps).toContain(
      "aria-controls={selectedId === r.appId ? 'app-detail-panel' : undefined}",
    );
    expect(apps).toContain('id="app-detail-panel"');
  });

  it('nút Đóng trong panel vẫn trả tiêu điểm về nút Xem/dự phòng ô tìm kiếm', () => {
    for (const [name, src] of both) {
      expect(src, name).toContain(
        'if (detailTriggerRef.current?.isConnected) detailTriggerRef.current.focus(); else searchRef.current?.focus();',
      );
      expect(src, name).toContain('detailTriggerRef.current = e.currentTarget;');
    }
  });
});

describe('vòng 66 S3 — viền tiêu điểm có Highlight ở forced-colors', () => {
  it('không dòng viền tiêu điểm nào thiếu Highlight, đủ 6 focus-visible + 1 focus mỗi tệp', () => {
    for (const [name, src] of both) {
      expect(focusOutlineLinesWithoutHighlight(src), name).toEqual([]);
      expect(count(src, 'focus-visible:forced-colors:outline-[Highlight]'), name).toBe(6);
      expect(count(src, 'focus:forced-colors:outline-[Highlight]'), name).toBe(1);
    }
  });

  it('vùng bảng cuộn ngang và hộp đang tải giữ vai trò/tiêu điểm như cũ', () => {
    expect(orgs).toContain('role="region" aria-label="Danh sách cơ sở y tế, cuộn ngang để xem thêm cột"');
    expect(apps).toContain('role="region" aria-label="Danh sách ứng dụng hệ thống, cuộn ngang để xem thêm cột"');
    for (const [name, src] of both) {
      expect(src, name).toContain('tabIndex={0}');
      expect(src, name).toContain('ref={loadingRef} tabIndex={-1}');
      expect(src, name).toContain('role="status" aria-live="polite"');
      expect(src, name).not.toMatch(/tabIndex=\{[1-9]/);
    }
  });
});

describe('vòng 66 S3 — tên khớp chữ hiện, đích chạm 44px, vùng live không bọc nút', () => {
  it('tên truy cập nút Xem/Đóng chứa chữ nhìn thấy, nút giữ min 44px', () => {
    expect(orgs).toContain("aria-label={`Xem chi tiết cơ sở ${r.name || '(chưa đặt tên)'}`}");
    expect(apps).toContain('aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId}`}');
    for (const [name, src] of both) {
      expect(count(src, 'min-h-[44px] min-w-[44px]'), name).toBeGreaterThanOrEqual(4);
      expect(src, name).not.toMatch(/role="(?:alert|status)"[^>]*>\s*<button/);
      expect(src, name).toContain('<p role="alert">{error}</p>');
    }
  });

  it('không tệp nào chứa chữ Hán và có chú thích tiếng Việt có dấu của vòng này', () => {
    for (const [name, src] of both) {
      expect(src, name).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src, name).toContain('Vòng 66 S3 a11y');
    }
  });
});
