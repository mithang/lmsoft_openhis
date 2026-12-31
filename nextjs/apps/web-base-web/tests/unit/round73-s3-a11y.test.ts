import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 73 slice S3 web-base-web — a11y OrgsClient +
 * SystemAppsClient (cặp song sinh chỉ-đọc): forced-colors
 * Highlight/GrayText, trả tiêu điểm khi đóng chi tiết,
 * aria khớp chữ hiện (WCAG 2.5.3/4.1.2), đích chạm 44px.
 *
 * Lỗi thật còn sót:
 *
 * 1. Hai tệp chưa từng có GrayText và vạch trái nhấn của hộp
 *    lỗi (đỏ), hộp đang tải (một xanh) và panel chi tiết
 *    (một xanh) chưa có Highlight ở forced-colors như
 *    Mau3States/Mau3Alert vòng 72, DetailGroups vòng 71 —
 *    màu tác giả bị cưỡng bức về cùng màu viền thường nên
 *    vạch nhấn phân biệt trạng thái biến mất. Nay cả ba
 *    vạch trái mỗi tệp lấy Highlight hệ thống.
 *
 * 2. Chữ gợi ý (placeholder) ô tìm kiếm chỉ khai màu tác
 *    giả #4c6272: ở forced-colors màu này bị cưỡng bức về
 *    màu chữ nhập thật nên gợi ý trông như dữ liệu đã nhập.
 *    Nay placeholder lấy GrayText hệ thống ở forced-colors,
 *    phân biệt được với chữ đã gõ mà không dựa vào màu
 *    tác giả (WCAG 1.4.1).
 *
 * 3. Nút "Đóng chi tiết" chỉ kiểm isConnected trước khi
 *    trả tiêu điểm về nút Xem: nút Xem còn trong DOM nhưng
 *    visibility:hidden hoặc nằm trong cây inert/aria-hidden
 *    (cùng họ residual OceanConfirmDialog vòng 72) thì
 *    focus() lặng lẽ thất bại, tiêu điểm rơi về đầu trang
 *    thay vì lùi về ô tìm kiếm. Nay kiểm thêm
 *    getComputedStyle + closest('[inert],[aria-hidden]').
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn
 * hình thật (BLOCKED trong VM: không có NVDA/VoiceOver/
 * Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const orgs = read('src/components/OrgsClient.tsx');
const apps = read('src/components/SystemAppsClient.tsx');

const twins = [
  { name: 'OrgsClient', src: orgs, testids: ['orgs-error', 'orgs-loading', 'org-detail'] },
  { name: 'SystemAppsClient', src: apps, testids: ['apps-error', 'apps-loading', 'app-detail'] },
];

describe('vòng 73 S3 — vạch trái nhấn có Highlight ở forced-colors', () => {
  it.each(twins)('$name: hộp lỗi/tải/panel chi tiết đủ 3 vạch Highlight', ({ src }) => {
    expect(count(src, 'forced-colors:border-l-[Highlight]')).toBe(3);
  });

  it('vạch Highlight gắn đúng hộp lỗi, hộp tải và panel chi tiết', () => {
    for (const { src, testids } of twins) {
      for (const id of testids) {
        const line = src.split('\n').find((l) => l.includes(`data-testid="${id}"`));
        expect(line, id).toBeDefined();
        // Panel chi tiết khai class ở dòng riêng sau data-testid
        // hoặc cùng khối: kiểm trong cửa sổ 4 dòng quanh nó.
        const idx = src.indexOf(`data-testid="${id}"`);
        const window = src.slice(Math.max(0, idx - 400), idx + 400);
        expect(window, id).toContain('forced-colors:border-l-[Highlight]');
      }
    }
  });
});

describe('vòng 73 S3 — placeholder GrayText ở forced-colors', () => {
  it.each(twins)('$name: ô tìm kiếm placeholder lấy GrayText hệ thống', ({ src }) => {
    expect(count(src, 'forced-colors:placeholder:text-[GrayText]')).toBe(1);
    expect(src).toContain('placeholder:text-[#4c6272]');
  });
});

describe('vòng 73 S3 — đóng chi tiết trả tiêu điểm an toàn', () => {
  it.each(twins)(
    '$name: nút Xem ẩn/inert/aria-hidden thì lùi về ô tìm kiếm',
    ({ src }) => {
      expect(src).toContain("getComputedStyle(detailTriggerRef.current).visibility === 'hidden'");
      expect(src).toContain(`closest('[inert],[aria-hidden="true"]')`);
      expect(src).toContain('searchRef.current?.focus()');
    },
  );
});

describe('vòng 73 S3 — aria khớp chữ hiện, đích chạm 44px (guard)', () => {
  it('OrgsClient: aria-expanded/controls + tên nút chứa chữ hiện', () => {
    expect(orgs).toContain('aria-expanded={selected !== null && selected === r}');
    expect(orgs).toContain("'org-detail-panel'");
    expect(orgs).toContain('aria-label={`Xem chi tiết cơ sở ${r.name');
    expect(orgs).toContain('aria-label={`Đóng chi tiết cơ sở ${selected.name');
    // role=alert chỉ bọc câu lỗi, nút thử lại ngoài vùng live.
    expect(orgs.indexOf('role="alert"')).toBeLessThan(orgs.indexOf('data-testid="orgs-retry"'));
    expect(count(orgs, 'min-h-[44px]')).toBeGreaterThanOrEqual(5);
    expect(count(orgs, 'min-w-[44px]')).toBeGreaterThanOrEqual(4);
  });

  it('SystemAppsClient: aria-expanded/controls + tên nút chứa chữ hiện', () => {
    expect(apps).toContain('aria-expanded={selectedId === r.appId}');
    expect(apps).toContain("'app-detail-panel'");
    expect(apps).toContain('aria-label={`Xem chi tiết ứng dụng ${r.appName');
    expect(apps).toContain('aria-label={`Đóng chi tiết ứng dụng ${selected.appName');
    expect(apps.indexOf('role="alert"')).toBeLessThan(apps.indexOf('data-testid="apps-retry"'));
    expect(count(apps, 'min-h-[44px]')).toBeGreaterThanOrEqual(5);
    expect(count(apps, 'min-w-[44px]')).toBeGreaterThanOrEqual(4);
  });

  it('viền tiêu điểm bàn phím giữ Highlight ở cả hai tệp', () => {
    for (const { src } of twins) {
      expect(count(src, 'focus-visible:forced-colors:outline-[Highlight]')).toBeGreaterThanOrEqual(5);
      expect(src).not.toContain('tabIndex={1}');
    }
  });
});
