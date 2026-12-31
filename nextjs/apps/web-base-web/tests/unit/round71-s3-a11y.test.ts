import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DetailGroups } from '@/components/DetailGroups';
import { focusRestoreTarget, trapFocusIndex } from '@/lib/form-a11y';

/**
 * Vòng 71 slice S3 web-base-web — a11y DetailGroups,
 * VisitNumChart, form-a11y: forced-colors Highlight/GrayText,
 * tiêu điểm thấy được, aria khớp chữ hiện, đích chạm 44px,
 * trả tiêu điểm khi nút mở tự gỡ/ẩn, không cướp tiêu điểm.
 *
 * Lỗi thật còn sót:
 *
 * 1. VisitNumChart chưa từng có Highlight: 6 viền focus-visible
 *    (4 liên kết thử lại/trạng thái, 2 vùng cuộn biểu đồ/bảng)
 *    chỉ màu tác giả #003087, ring là box-shadow bị
 *    forced-colors gỡ. Chuỗi SVG ngoại trú #003087 nét liền /
 *    nội trú #768692 nét đứt, lưới, chữ trục đều bị ép về cùng
 *    CanvasText; ô mẫu chú giải nét liền là nền màu bị ép về
 *    Canvas nên biến mất, chỉ còn nét đứt phân biệt hai chuỗi.
 *    Nay ngoại trú Highlight, nội trú/lưới GrayText, trục/chữ
 *    CanvasText, viền tiêu điểm Highlight như vòng 64–70.
 *
 * 2. DetailGroups: id tiêu đề `detail-group-title-${gi}` chỉ theo
 *    chỉ số nhóm — hai khối DetailGroups trên cùng trang trùng
 *    id, aria-labelledby của khối sau trỏ về tiêu đề khối đầu.
 *    Giá trị trống hiện "—" (fmtDetail đã đổi null thành "—")
 *    không có chữ cho trình đọc màn hình, dấu gạch bị bỏ qua
 *    nên nghe như nhãn không có giá trị. Nay id duy nhất theo
 *    instance (useId), "—" aria-hidden kèm sr-only
 *    "Chưa có dữ liệu" như ClientsDataPanel.
 *
 * 3. form-a11y focusRestoreTarget: nút mở còn trong DOM, không
 *    disabled nhưng không nhận được tiêu điểm nữa
 *    (visibility:hidden — vẫn có rect nên kiểm tra vòng 70
 *    lọt, trong cây inert/aria-hidden, hoặc là phần tử gốc
 *    html) thì focus() lặng lẽ thất bại, tiêu điểm rơi về đầu
 *    trang. Thêm cờ unfocusable tùy chọn: có cờ thì lùi về
 *    main/none như nút đã gỡ. Nơi gọi OceanConfirmDialog ngoài
 *    phạm vi vòng này chưa truyền cờ — residual ghi ở docs.
 *
 * Guard quét tĩnh + render thật DetailGroups, không thay kiểm
 * chứng trình đọc màn hình thật (BLOCKED trong VM: không có
 * NVDA/VoiceOver/Orca) hay web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const detail = read('src/components/DetailGroups.tsx');
const chart = read('src/components/VisitNumChart.tsx');

/** Mọi dòng khai viền tiêu điểm màu tác giả phải kèm Highlight. */
function focusOutlineLinesWithoutHighlight(src: string): string[] {
  return src
    .split('\n')
    .filter(
      (line) =>
        /focus(?:-visible|-within)?:outline-(?:\[#003087\]|red-700)/.test(line) &&
        !line.includes('forced-colors:'),
    )
    .map((line) => line.trim().slice(0, 120));
}

describe('vòng 71 S3 — VisitNumChart forced-colors Highlight/GrayText', () => {
  it('6 viền tiêu điểm (4 liên kết + 2 vùng cuộn) đều có Highlight', () => {
    expect(focusOutlineLinesWithoutHighlight(chart)).toEqual([]);
    expect(count(chart, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(6);
  });

  it('chuỗi ngoại trú Highlight, nội trú + lưới GrayText, trục/chữ CanvasText', () => {
    // Đường + điểm ngoại trú; đường + điểm nội trú; lưới ngang.
    expect(count(chart, 'forced-colors:[stroke:Highlight]')).toBe(1);
    expect(count(chart, 'forced-colors:[fill:Highlight]')).toBe(1);
    expect(count(chart, 'forced-colors:[stroke:GrayText]')).toBe(2);
    expect(count(chart, 'forced-colors:[fill:GrayText]')).toBe(1);
    expect(count(chart, 'forced-colors:[stroke:CanvasText]')).toBe(1);
    // "Số người", nhãn trục tung, nhãn tháng.
    expect(count(chart, 'forced-colors:[fill:CanvasText]')).toBe(3);
    // Viền điểm dữ liệu về Canvas để điểm tách khỏi đường.
    expect(count(chart, 'forced-colors:[stroke:Canvas]')).toBe(2);
  });

  it('ô mẫu chú giải + thẻ tổng phân biệt được khi nền màu bị ép', () => {
    // Chấm huy hiệu phạm vi + 2 ô mẫu nét liền (thẻ tổng, chú giải).
    expect(count(chart, 'forced-colors:bg-[Highlight]')).toBe(3);
    // 2 ô mẫu nét đứt (thẻ tổng, chú giải).
    expect(count(chart, 'forced-colors:border-[GrayText]')).toBe(2);
    // Vòng 78 S3: huy hiệu + chip ngoại trú Highlight (hộp rỗng vòng 77) 2→5.
    expect(count(chart, 'forced-colors:border-l-[Highlight]')).toBe(5);
    expect(count(chart, 'forced-colors:border-l-[GrayText]')).toBe(2); // vòng 78 S3: chip nội trú
    // Vạch trên khung biểu đồ + khung bảng.
    expect(count(chart, 'forced-colors:border-t-[Highlight]')).toBe(2);
  });

  it('aria khớp chữ hiện + đích chạm 44px giữ nguyên (guard)', () => {
    expect(chart).toContain('Thử tải lại trang chủ');
    expect(chart).toContain('Xem trạng thái kết nối');
    expect(chart).not.toContain('aria-label="Thử tải lại');
    expect(chart).toContain('aria-label="Biểu đồ số lượng người khám 12 tháng"');
    expect(chart).toContain('caption="Số lượng người khám theo tháng (ngoại trú / nội trú)"');
    expect(chart.match(/min-h-\[(?:[0-3]\d|4[0-3])px\]/g) ?? []).toEqual([]);
    expect(count(chart, 'min-h-[44px]')).toBeGreaterThanOrEqual(6);
    // Không tự cướp tiêu điểm: component chỉ đọc, không focus().
    expect(chart).not.toContain('.focus()');
    expect(chart).not.toContain('autoFocus');
  });
});

describe('vòng 71 S3 — DetailGroups id duy nhất + giá trị trống có chữ', () => {
  it('hai khối trên cùng trang không trùng id, aria-labelledby trỏ đúng tiêu đề của mình', () => {
    const html = renderToStaticMarkup(
      createElement(
        Fragment,
        null,
        createElement(DetailGroups, {
          groups: [{ title: 'Nhận dạng', rows: [{ label: 'Mã', value: 'A1' }] }],
        }),
        createElement(DetailGroups, {
          groups: [{ title: 'Cung ứng', rows: [{ label: 'Nhà sản xuất', value: 'B2' }] }],
        }),
      ),
    );
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    const labelledby = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map((m) => m[1]);
    expect(labelledby).toEqual(ids);
    expect(html).toContain('Nhận dạng');
    expect(html).toContain('Cung ứng');
  });

  it('giá trị trống hoặc "—" hiện gạch cho mắt, chữ "Chưa có dữ liệu" cho trình đọc', () => {
    const html = renderToStaticMarkup(
      createElement(DetailGroups, {
        groups: [
          {
            title: 'Nhận dạng',
            rows: [
              { label: 'Mã BHYT', value: '—' },
              { label: 'Tên BHYT', value: '  ' },
              { label: 'Mã hạng mục', value: 'DV01' },
            ],
          },
        ],
      }),
    );
    expect(count(html, 'Chưa có dữ liệu')).toBe(2);
    expect(count(html, 'aria-hidden="true">—</span>')).toBe(2);
    expect(html).toContain('DV01');
    expect(count(html, 'Chưa có dữ liệu')).toBe(2);
  });

  it('vạch trái một xanh có Highlight ở forced-colors, không phần tử tương tác', () => {
    // Hộp rỗng toàn cục, đầu nhóm, hộp nhóm rỗng.
    expect(count(detail, 'forced-colors:border-l-[Highlight]')).toBe(3);
    expect(detail).not.toContain('<button');
    expect(detail).not.toContain('onClick');
    expect(detail).not.toContain('tabIndex');
    expect(detail).not.toContain('.focus()');
    expect(detail).not.toContain('autoFocus');
  });
});

describe('vòng 71 S3 — form-a11y trả tiêu điểm khi nút mở không còn nhận được', () => {
  it('nút mở còn trong DOM nhưng unfocusable thì lùi về main/none, không focus lặng lẽ', () => {
    expect(
      focusRestoreTarget({
        connected: true,
        disabled: false,
        isBody: false,
        hasMain: true,
        unfocusable: true,
      }),
    ).toBe('main');
    expect(
      focusRestoreTarget({
        connected: true,
        disabled: false,
        isBody: false,
        hasMain: false,
        unfocusable: true,
      }),
    ).toBe('none');
  });

  it('không truyền cờ hoặc cờ false giữ nguyên hành vi vòng 27/44', () => {
    expect(
      focusRestoreTarget({ connected: true, disabled: false, isBody: false, hasMain: true }),
    ).toBe('opener');
    expect(
      focusRestoreTarget({
        connected: true,
        disabled: false,
        isBody: false,
        hasMain: true,
        unfocusable: false,
      }),
    ).toBe('opener');
    expect(
      focusRestoreTarget({ connected: false, disabled: false, isBody: false, hasMain: true }),
    ).toBe('main');
  });

  it('trapFocusIndex giữ vòng Tab, không cướp khi không có nút', () => {
    expect(trapFocusIndex(0, 2, false)).toBe(1);
    expect(trapFocusIndex(1, 2, false)).toBe(0);
    expect(trapFocusIndex(0, 2, true)).toBe(1);
    expect(trapFocusIndex(-1, 0, false)).toBe(-1);
  });
});
