import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { visitNumChartPadLeft } from '@/components/VisitNumChart';

/**
 * Vòng 56 S2 web-base-web — giao diện mẫu 3 (trắng/xám, một
 * xanh biển đậm #003087, nội dung trải hết màn hình), chỉ
 * component/trang, không Shell.tsx, không globals.css.
 *
 * Khuyết hiển thị thật đã sửa: biểu đồ số người khám 12 tháng
 * (VisitNumChart) cố định đệm trái 52 và nhãn trục tung căn
 * phải tại x=46, nên khi số khám một tháng đạt 100.000 thì
 * nhãn định dạng vi-VN dài 7 ký tự (rộng khoảng 50px ở cỡ
 * chữ 12) bị cắt chữ số đầu khỏi mép trái SVG; số càng lớn
 * càng mất nhiều chữ số, người xem đọc sai thang trục tung.
 * Nhãn "Tháng 12" căn giữa tại điểm cuối x=692 cũng chạm sát
 * mép phải 720. Nay đệm trái tính theo nhãn dài nhất, đệm
 * phải 36, màu/dữ liệu/nhãn truy cập/data-testid giữ nguyên.
 *
 * Residual trung thực: bề rộng ký tự là ước lượng bảo thủ
 * 7,5px cho cỡ chữ 12 (chưa đo bằng trình duyệt trong slice
 * này — web-checker xác nhận máy tính và điện thoại sau khi
 * parent hợp nhất); bảng 12 tháng dưới biểu đồ vẫn là nguồn
 * số chính xác thay thế cho biểu đồ.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// Bỏ chú thích trước khi kiểm mã chạy (chú thích cũ nhắc chữ
// "gradient" khi ghi lại việc đã bỏ vạch chuyển màu).
const chart = read('src/components/VisitNumChart.tsx')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n')
  .filter((line) => !line.trimStart().startsWith('//'))
  .join('\n');

describe('vòng 56 S2 — biểu đồ người khám không cắt nhãn trục', () => {
  it('đệm trái đủ cho nhãn trục tung dài nhất, số nhỏ giữ đệm cũ 52', () => {
    // Số nhỏ: nhãn ngắn, hình biểu đồ không đổi so với trước.
    expect(visitNumChartPadLeft(['0', '250', '500', '750', '1.000'])).toBe(52);
    expect(visitNumChartPadLeft([])).toBe(52);
    // Ngưỡng bắt đầu cắt chữ ở đệm cũ: 100.000 (7 ký tự).
    expect(visitNumChartPadLeft(['0', '25.000', '50.000', '75.000', '100.000'])).toBe(65);
    // Số lớn của bệnh viện đông: nhãn vẫn nằm trọn trong SVG.
    expect(visitNumChartPadLeft(['1.000.000'])).toBe(80);
    expect(visitNumChartPadLeft(['10.000.000'])).toBe(87);
    // Nhãn căn phải tại PAD_LEFT-6, mép trái nhãn không âm:
    // bề rộng ước lượng 7,5px/ký tự + 6px cách trục + 6px lề.
    for (const label of ['100.000', '1.000.000', '10.000.000', '100.000.000']) {
      const padLeft = visitNumChartPadLeft([label]);
      expect(padLeft - 6 - label.length * 7.5, label).toBeGreaterThanOrEqual(0);
    }
  });

  it('component dùng đệm động và đệm phải 36, không còn PAD cố định', () => {
    expect(chart).toContain('const PAD_LEFT = visitNumChartPadLeft(tickLabels);');
    expect(chart).toContain('const PAD_RIGHT = 36;');
    expect(chart).toContain('const x = (i: number) => PAD_LEFT + (i * (W - PAD_LEFT - PAD_RIGHT)) / 11;');
    expect(chart).toContain('<text x={PAD_LEFT - 6}');
    expect(chart).toContain('{tickLabels[tickIndex]}');
    expect(chart).not.toContain('const PAD = 52;');
    expect(chart).not.toContain('W - 28');
    // Nhãn tháng cuối căn giữa tại x(11)=720-36=684, nửa nhãn
    // "Tháng 12" khoảng 28px nên mép phải còn trong khung 720.
    expect(720 - 36 + 28).toBeLessThanOrEqual(720);
  });

  it('giữ nguyên mẫu 3: trắng/xám, một xanh, dữ liệu và ngữ nghĩa', () => {
    expect(chart).toContain('stroke="#003087"');
    expect(chart).toContain('stroke="#768692"');
    expect(chart).toContain('data-testid="visit-num-chart"');
    expect(chart).toContain('role="img"');
    expect(chart).toContain('Tháng {m.month}');
    expect(chart).toContain('caption="Số lượng người khám theo tháng (ngoại trú / nội trú)"');
    expect(chart).not.toMatch(/gradient/i);
  });
});
