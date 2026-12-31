import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 85 S2 web-base-web — giao diện mẫu 3 trong src/app +
 * src/components (không Shell.tsx, không globals.css): top bar
 * #003087, menu ngang không sidebar, trắng nghiêm túc một
 * xanh, full màn hình, không gradient/nhiều màu, đích chạm
 * 44px, chữ >=14px. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền 905ab8600, toàn bộ .tsx
 * src/app ngoài api + src/components trừ Shell): text-xs/
 * text-[13px] 0 sau vòng 82–83, gradient/đa sắc/bóng nặng 0,
 * đỏ chỉ lỗi/khóa/phá hủy thật, mọi nút/liên kết/ô nhập
 * min-h 44–48px. Hai residual thật còn sót:
 * - Chữ SVG của biểu đồ số người khám (VisitNumChart) là nơi
 *   duy nhất còn dưới sàn 14px: tiêu đề trục fontSize 13,
 *   nhãn trục tung và nhãn tháng fontSize 12 — vòng 82–83 quét
 *   text-xs/text-[13px] nên bỏ sót thuộc tính fontSize của
 *   SVG, trong khi mọi chữ hiển thị khác của cổng đã >=14px.
 *   Đệm trái động vòng 56 (7,5px/ký tự + 12) vẫn đủ ở cỡ 14:
 *   nhãn dài nhất theo từng ngưỡng đệm (5/7/9/10 ký tự) rộng
 *   tối đa khoảng 7,7px/ký tự số nên mép trái nhãn vẫn >=0.
 * - Hộp lỗi thứ hai của AppOrgAuthClient mang cả font-bold
 *   lẫn font-medium trong cùng className (hộp lỗi thứ nhất
 *   cùng tệp và mọi hộp lỗi mẫu 3 khác chỉ font-bold): độ đậm
 *   thật do thứ tự trong stylesheet quyết định chứ không do
 *   thứ tự class, nên ý đồ trình bày không xác định.
 *
 * Senior tự duyệt: ba fontSize của biểu đồ lên 14 (giữ nguyên
 * viewBox/min-w-[560px]/đệm/nhãn tháng đầy đủ/màu một xanh
 * #003087 + xám nội trú, dữ liệu, aria, data-testid); bỏ
 * font-medium thừa khỏi hộp lỗi AppOrgAuthClient, giữ
 * font-bold như chuẩn hộp lỗi. Không thêm chữ mới, không đổi
 * logic/API/route. Test cũ stale round39-s5 khóa
 * fontSize="12" x2 mâu thuẫn sàn chữ 14px hiện hành — ngoài
 * phạm vi slice này (chỉ test round85-s2), parent cập nhật
 * khi hợp nhất. Residual: SVG co theo bề rộng khung cuộn
 * (min-w 560 < viewBox 720) nên chữ render trên điện thoại
 * vẫn nhỏ hơn 14px vật lý; nâng min-w lên 720 sẽ phá khóa
 * in ấn round72-s5 + selector globals.css (S5), để vòng sau
 * phối hợp S5. Chưa kiểm trình duyệt trong slice này —
 * web-checker xác nhận sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const tsxIn = (dir: string): string[] =>
  readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return rel === 'src/app/api' ? [] : tsxIn(rel);
    return e.name.endsWith('.tsx') ? [rel] : [];
  });

const allTsx = [...tsxIn('src/app'), ...tsxIn('src/components')].filter(
  (rel) => rel !== 'src/components/Shell.tsx',
);
const chart = strip(read('src/components/VisitNumChart.tsx'));
const appOrg = strip(read('src/components/AppOrgAuthClient.tsx'));

describe('vòng 85 S2 — chữ biểu đồ đạt sàn 14px, hộp lỗi hết xung đột độ đậm', () => {
  it('toàn bộ src/app + src/components (trừ Shell) không còn fontSize SVG dưới 14', () => {
    const offenders = allTsx.filter((rel) =>
      /fontSize="(?:[0-9]|1[0-3])"/.test(strip(read(rel))),
    );
    expect(offenders).toEqual([]);
  });

  it('biểu đồ số người khám: ba nhãn SVG cùng fontSize 14, hình học/màu mẫu 3 giữ nguyên', () => {
    expect(chart.match(/fontSize="14"/g) ?? []).toHaveLength(3);
    expect(chart).toContain('viewBox={`0 0 ${W} ${H}`}');
    expect(chart).toContain('className="h-auto min-w-[560px] max-w-full w-full"');
    expect(chart).toContain('const PAD_LEFT = visitNumChartPadLeft(tickLabels);');
    expect(chart).toContain('Tháng {m.month}');
    expect(chart).toContain('stroke="#003087"');
    expect(chart).not.toMatch(/bg-gradient|from-(red|green|amber|purple|pink|teal|cyan)-/);
  });

  it('AppOrgAuthClient: hộp lỗi chỉ một độ đậm font-bold như chuẩn hộp lỗi mẫu 3', () => {
    expect(appOrg).not.toContain('[&_[role=alert]]:!pl-0 font-medium');
    expect(
      appOrg.match(/border-l-red-700[^"]*font-bold leading-relaxed text-red-800/g) ?? [],
    ).toHaveLength(2);
  });

  it('bất biến mẫu 3 ở tệp chạm: đích chạm 44px, không căn giữa cụm', () => {
    for (const src of [chart, appOrg]) {
      expect(src).toMatch(/min-h-\[(?:44|48)px\]/);
      expect(src).not.toContain('mx-auto');
      expect(src).not.toMatch(/text-xs\b|text-\[(?:[0-9]|1[0-3])px\]/);
    }
  });
});
