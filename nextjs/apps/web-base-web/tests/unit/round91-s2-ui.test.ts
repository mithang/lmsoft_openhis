import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 91 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * top bar #003087, menu ngang không sidebar, trắng nghiêm túc
 * một xanh, content full màn hình, chữ >=14px, đích >=44px.
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét nền f18e9876e, src/app): bảng màu đã
 * sạch (một xanh #003087, đỏ #B91C1C chỉ trạng thái lỗi/khóa,
 * không gradient/đa màu, chữ nhỏ nhất text-sm, max-w chỉ
 * max-w-none). Khuyết thật còn sót ở chỉ báo tiêu điểm:
 * - Nút tab dạng bào chế là điều khiển tương tác duy nhất chỉ
 *   có outline mà thiếu ring, trong khi mọi nút/liên kết khác
 *   trong src/app đều có outline 2px + ring 2px offset 2.
 * - 5 vùng cuộn bảng tabIndex 0 (CatalogClient, DutyDoctors,
 *   trang chủ x2, UsersClient) cũng chỉ có outline, thiếu ring
 *   như các phần tử nhận tiêu điểm còn lại — người dùng bàn
 *   phím tab tới vùng bảng thấy quầng tiêu điểm mỏng hơn hẳn.
 * - Section đổi mật khẩu tabIndex -1 chỉ có outline
 *   focus-visible, thiếu ring khi nhận tiêu điểm chương trình
 *   và thiếu bộ viền forced-colors mà chính hai thông báo
 *   lỗi/thành công trong cùng tệp đã có từ vòng 83.
 * Senior tự duyệt: bổ sung ring đúng chuẩn hiện hành cho 7
 * chỗ trên (tab: focus-visible:ring; vùng cuộn:
 * focus-visible:ring; section: focus:ring + forced-colors),
 * không đổi nghiệp vụ/API/route/data-testid/aria/nội dung.
 * Chưa kiểm trình duyệt trong slice — web-checker xác nhận
 * sau hợp nhất.
 */
const appDir = join(process.cwd(), 'src/app');
const tsxFiles: string[] = [];
const walk = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.tsx')) tsxFiles.push(full);
  }
};
walk(appDir);
const sources = tsxFiles.map((file) => ({
  file: file.slice(appDir.length + 1),
  text: readFileSync(file, 'utf8'),
}));
const all = sources.map((s) => s.text).join('\n');
const read = (rel: string) => readFileSync(join(appDir, rel), 'utf8');

describe('vòng 91 S2 — chỉ báo tiêu điểm đủ outline + ring trong src/app', () => {
  it('mọi chuỗi class có focus-visible:outline-2 đều kèm ring cùng chuỗi', () => {
    const offenders: string[] = [];
    for (const { file, text } of sources) {
      for (const match of text.matchAll(
        /className=(?:"([^"]*)"|\{`([^`]*)`\})/g,
      )) {
        const cls = match[1] ?? match[2] ?? '';
        if (cls.includes('focus-visible:outline-2') && !cls.includes('ring-2')) {
          offenders.push(file);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('nút tab dạng bào chế có ring tiêu điểm như mọi nút khác', () => {
    const tabs = read('du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
    expect(tabs).toContain(
      'focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] ' +
        'focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2',
    );
    // Đích chạm và trạng thái chọn giữ nguyên.
    expect(tabs).toContain('min-h-[44px] min-w-[44px]');
    expect(tabs).toContain('aria-selected={tab === t.key}');
  });

  it('section đổi mật khẩu có ring khi nhận tiêu điểm và viền forced-colors', () => {
    const client = read('doi-mat-khau/ChangePasswordClient.tsx');
    const panel = client.slice(client.indexOf('id="change-password-panel"'));
    const panelClass = panel.slice(0, panel.indexOf('aria-labelledby'));
    expect(panelClass).toContain('focus:ring-2 focus:ring-[#003087] focus:ring-offset-2');
    expect(panelClass).toContain('focus:forced-colors:!outline-[Highlight]');
    expect(panelClass).toContain('focus-visible:forced-colors:outline-[Highlight]');
  });

  it('bất biến mẫu 3 trong src/app giữ nguyên', () => {
    expect(all).not.toContain('bg-gradient');
    expect(all).not.toContain('text-xs');
    expect(all).not.toMatch(/max-w-(xs|sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
    expect(all).toContain('bg-[#003087]');
  });
});
