import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 20 slice S4 web-base-web — a11y đợt tiếp theo cho form/bảng
 * cơ sở (OrgsClient) và ứng dụng (SystemAppsClient).
 * Quy trình sáu bước: (1) Planning: rà soát theo WCAG 2.2 AA + mẫu
 * HIS/EMR — focus-visible, aria label/expanded/controls, thứ tự tab,
 * đích chạm ≥44px, tương phản ocean, lỗi tiếng Việt có dấu; vòng
 * 18/19 đã phủ region cuộn/phân trang/nhãn dòng, khoảng trống thật
 * còn lại là mất tiêu điểm khi nút đang giữ tiêu điểm bị gỡ khỏi
 * DOM (xóa từ khóa, đóng chi tiết, thử tải lại sau lỗi). Senior tự
 * duyệt phạm vi chỉ trình bày/tiêu điểm, không đổi nghiệp vụ;
 * (2) Review kế hoạch: chỉ hai component nền trên + test này, không
 * Shell.tsx/globals.css/middleware/từ điển/backend/docs vòng chung,
 * tránh file premium; (3) Development: trả tiêu điểm về ô tìm kiếm
 * khi xóa từ khóa, về nút Xem khi đóng chi tiết (dự phòng ô tìm
 * kiếm nếu dòng đã bị lọc mất), tiêu điểm đi theo trạng thái khi
 * thử tải lại, nhãn ngữ cảnh cho nút xóa/đóng, gợi ý bàn phím ô
 * tìm kiếm; (4) Testing: test khóa này + round18-s2 + round19-s2 +
 * round13-s3 + tsc phạm vi, không next build/login/POST;
 * (5) Review kết quả: đối chiếu từng đường mất tiêu điểm hai phía;
 * (6) Publishing: parent merge/push, worker chỉ commit trên nhánh.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const orgs = read('src/components/OrgsClient.tsx');
const apps = read('src/components/SystemAppsClient.tsx');
const both = [
  ['OrgsClient', orgs],
  ['SystemAppsClient', apps],
] as const;

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 20 S4: xóa từ khóa không làm mất tiêu điểm', () => {
  it('ô tìm kiếm có ref, đúng type và gợi ý bàn phím, nhãn bao quanh', () => {
    for (const [name, s] of both) {
      expect(s, name).toContain('ref={searchRef}');
      expect(s, name).toContain('type="search"');
      expect(s, name).toContain('autoComplete="off"');
      expect(s, name).toContain('enterKeyHint="search"');
      // Vòng 81 S3: Xóa từ khóa tiền kiểm ô tìm (ẩn/inert/
      // aria-hidden thì lùi main) trước khi focus như vòng 80.
      expect(s, name).toContain("onClick={() => { setQuery(''); if (!isFocusableTarget(searchRef.current)) focusMain(); else searchRef.current?.focus(); }}");
    }
    expect(orgs).toContain('aria-label="Xóa từ khóa tìm kiếm cơ sở"');
    expect(apps).toContain('aria-label="Xóa từ khóa tìm kiếm ứng dụng"');
  });
});

describe('vòng 20 S4: đóng chi tiết trả tiêu điểm về nút Xem', () => {
  it('nút Xem ghi lại nút kích hoạt, nút đóng trả tiêu điểm hoặc dự phòng ô tìm kiếm', () => {
    expect(orgs).toContain(
      'onClick={(e) => { detailTriggerRef.current = e.currentTarget; const idx = (orgs ?? []).indexOf(r); setSelectedIdx((prev) => (prev === idx ? null : idx)); }}', // Vòng 66 S3: bấm lại dòng đang mở thì đóng panel (disclosure hai chiều).
    );
    expect(apps).toContain(
      'onClick={(e) => { detailTriggerRef.current = e.currentTarget; setSelectedId((prev) => (prev === r.appId ? null : r.appId)); }}', // Vòng 66 S3: bấm lại dòng đang mở thì đóng panel.
    );
    for (const [name, s] of both) {
      expect(s, name).toContain(
        'if (detailTriggerRef.current?.isConnected) detailTriggerRef.current.focus(); else searchRef.current?.focus();',
      );
      expect(s, name).toContain('aria-expanded=');
      expect(s, name).toContain('aria-labelledby=');
    }
    expect(orgs).toContain("aria-label={`Đóng chi tiết cơ sở ${selected.name || '(chưa đặt tên)'}`}");
    expect(apps).toContain('aria-label={`Đóng chi tiết ứng dụng ${selected.appName || selected.appId}`}');
  });
});

describe('vòng 20 S4: thử tải lại sau lỗi giữ tiêu điểm theo trạng thái', () => {
  it('chỉ sau khi bấm thử lại tiêu điểm mới đi theo đang tải/kết quả', () => {
    for (const [name, s] of both) {
      expect(s, name).toContain('retryFocusRef.current = true; setReloadSeq((n) => n + 1);');
      expect(s, name).toContain('if (!retryFocusRef.current) return;');
      expect(s, name).toContain('retryRef.current?.focus();');
      expect(s, name).toContain('loadingRef.current?.focus();');
      expect(s, name).toContain('searchRef.current?.focus();');
      // Vùng đang tải nhận tiêu điểm chương trình, không vào thứ tự tab.
      expect(s, name).toContain('ref={loadingRef} tabIndex={-1}');
      expect(s, name).not.toMatch(/tabIndex=\{[1-9]/);
    }
  });
  it('lỗi tiếng Việt có dấu qua role alert, tải qua role status', () => {
    for (const [name, s] of both) {
      expect(s, name).toContain('role="alert"');
      expect(s, name).toContain("setError('Không kết nối được máy chủ, vui lòng thử lại')");
      expect(s, name).toContain('Đang tải dữ liệu…');
      expect(s, name).toContain('Thử tải lại danh sách');
    }
  });
});

describe('vòng 20 S4: đích chạm, focus-visible và tương phản ocean', () => {
  it('mọi nút/ô nhập tương tác đạt tối thiểu 44px và có focus-visible ocean', () => {
    for (const [name, s] of both) {
      const interactive = (s.match(/<button|<input/g) ?? []).length;
      const targets = (s.match(/min-h-\[44px\]/g) ?? []).length;
      expect(targets, name).toBeGreaterThanOrEqual(interactive);
      const focusable = (s.match(/focus-visible:(outline|ring)/g) ?? []).length;
      expect(focusable, name).toBeGreaterThanOrEqual(interactive);
    }
  });
  it('chữ lỗi/nút ocean trên nền tương ứng đạt AA 4,5:1', () => {
    // red-800 trên red-50 (hộp lỗi), red-700 trên trắng (nút thử lại),
    // ocean-header trên trắng/tint khi hover, muted làm placeholder.
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0a4d73', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0a4d73', '#edf5fa')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#476274', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#073b5c', '#f4f9fc')).toBeGreaterThanOrEqual(4.5);
  });
});
