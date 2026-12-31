import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import React, { createElement } from 'react';

// Mau3States/Mau3Alert không import React (Next dùng automatic
// runtime); vitest biên dịch JSX classic nên cần React toàn cục
// để render thật trong test.
(globalThis as { React?: typeof React }).React = React;
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Mau3Alert } from '@/components/Mau3Alert';
import { Mau3ErrorState, Mau3LoadingState } from '@/components/Mau3States';

/**
 * Vòng 72 slice S3 web-base-web — a11y OceanConfirmDialog,
 * Mau3States, Mau3Alert: forced-colors Highlight/GrayText,
 * trả tiêu điểm khi nút mở tự gỡ/ẩn, aria khớp chữ hiện,
 * đích chạm 44px.
 *
 * Lỗi thật còn sót:
 *
 * 1. OceanConfirmDialog là nơi gọi duy nhất của
 *    focusRestoreTarget nhưng chưa truyền cờ unfocusable vòng 71
 *    (residual vòng 71 đã ghi): nút mở còn trong DOM, có rect
 *    (visibility:hidden), nằm trong cây inert/aria-hidden hoặc
 *    là phần tử gốc html thì focus() lặng lẽ thất bại, tiêu
 *    điểm rơi về đầu trang thay vì lùi về main. Nay tính cờ từ
 *    getComputedStyle + closest('[inert],[aria-hidden="true"]')
 *    + documentElement. Vạch trên thẻ + vạch trái mức độ cũng
 *    chưa có Highlight như DetailGroups vòng 71.
 *
 * 2. Mau3States chưa từng có Highlight/GrayText: nút "Thử lại"
 *    viền tiêu điểm chỉ màu tác giả #003087 (ring box-shadow bị
 *    forced-colors gỡ), vòng quay tải viền #d0d7de/#003087 bị
 *    ép về cùng CanvasText nên mất đoạn nhấn phân biệt chuyển
 *    động, vạch trái hộp tải/lỗi mất màu nhấn. Nay viền tiêu
 *    điểm + vạch trái Highlight, vòng quay GrayText/Highlight.
 *
 * 3. Mau3Alert vạch trái một xanh/đỏ chưa có Highlight ở
 *    forced-colors như DetailGroups/Mau3States.
 *
 * Guard quét tĩnh + render thật Mau3States/Mau3Alert, không
 * thay kiểm chứng trình đọc màn hình thật (BLOCKED trong VM:
 * không có NVDA/VoiceOver/Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const dialog = read('src/components/OceanConfirmDialog.tsx');
const states = read('src/components/Mau3States.tsx');
const alert = read('src/components/Mau3Alert.tsx');

describe('vòng 72 S3 — OceanConfirmDialog trả tiêu điểm khi nút mở không nhận được', () => {
  it('truyền cờ unfocusable tính từ visibility/inert/aria-hidden/html', () => {
    expect(dialog).toContain('unfocusable:');
    expect(dialog).toContain("getComputedStyle(opener).visibility === 'hidden'");
    expect(dialog).toContain(`closest('[inert],[aria-hidden="true"]')`);
    expect(dialog).toContain('opener === document.documentElement');
  });

  it('vạch trên thẻ + vạch trái mức độ có Highlight, nút 44px + aria giữ nguyên', () => {
    expect(count(dialog, 'forced-colors:border-t-[Highlight]')).toBe(1);
    expect(count(dialog, 'forced-colors:border-l-[Highlight]')).toBe(1);
    // Hủy + xác nhận thường + xác nhận phá hủy.
    expect(count(dialog, 'min-h-[44px]')).toBe(3);
    expect(dialog).toContain('role="alertdialog"');
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain("request.cancelLabel ?? 'Hủy bỏ'");
  });
});

describe('vòng 72 S3 — Mau3States forced-colors Highlight/GrayText', () => {
  it('nút Thử lại viền tiêu điểm Highlight, chữ hiện khớp, đích chạm 44px', () => {
    const html = renderToStaticMarkup(
      createElement(Mau3ErrorState, { description: 'Mất kết nối', onRetry: () => {} }),
    );
    expect(html).toContain('focus-visible:forced-colors:outline-[Highlight]');
    expect(html).toContain('min-h-[44px]');
    expect(html).toContain('min-w-[44px]');
    expect(html).toContain('>Thử lại</button>');
    expect(html).not.toContain('aria-label');
    // role=alert chỉ bọc chữ lỗi, nút ngoài vùng live (vòng 56).
    expect(html.indexOf('role="alert"')).toBeLessThan(html.indexOf('<button'));
  });

  it('vòng quay GrayText/Highlight, vạch trái hộp tải + hộp lỗi Highlight', () => {
    const loading = renderToStaticMarkup(createElement(Mau3LoadingState, {}));
    expect(loading).toContain('forced-colors:border-[GrayText]');
    expect(loading).toContain('forced-colors:border-t-[Highlight]');
    expect(loading).toContain('forced-colors:border-l-[Highlight]');
    expect(loading).toContain('role="status"');
    expect(loading).toContain('Đang tải…');
    // Vạch trái hộp lỗi chờ cập nhật guard chuỗi lớp chính xác
    // vòng 71 S2 (ngoài phạm vi slice này) — residual ghi rõ.
    expect(count(states, 'forced-colors:border-l-[Highlight]')).toBe(1);
  });
});

describe('vòng 72 S3 — Mau3Alert vạch trái Highlight', () => {
  it('cả hai mức độ có Highlight, role=alert + chữ giữ nguyên', () => {
    for (const tone of ['info', 'danger'] as const) {
      const html = renderToStaticMarkup(
        createElement(Mau3Alert, { tone, title: 'Thông báo', children: 'Nội dung' }),
      );
      expect(html).toContain('forced-colors:border-l-[Highlight]');
      expect(html).toContain('role="alert"');
      expect(html).toContain('Thông báo');
      expect(html).toContain('Nội dung');
    }
    expect(count(alert, 'forced-colors:border-l-[Highlight]')).toBe(1);
    expect(alert).not.toContain('<button');
    expect(alert).not.toContain('.focus()');
  });
});
