import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 57 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar, content full-screen), nền 6b67fe63b.
 * Residual vòng 56 ở BllxTree: aria-label nút xem chi tiết mẫu
 * (đã ghép + chưa ghép) lấy tên bằng
 * nameLabel(firstNonBlank(Mbmc, Mbbm), …) rồi lại ghép mã trong
 * ngoặc — tên mẫu rỗng/toàn khoảng trắng/sai kiểu mà mã có thì
 * nhãn trùng "MÃ (MÃ) — xem chi tiết mẫu", khác nhãn nhìn thấy
 * templateLabel "(không rõ tên mẫu bệnh án) (MÃ)". Nút loại cùng
 * họ: tên loại rỗng mà mã có thì aria chỉ còn mã trần, fallback
 * tiếng Việt có dấu không bao giờ hiện và không khớp nhãn nhìn
 * thấy typeLabel. Quét fmt() trần còn lại trong aria-label/tiêu
 * đề của BllxTree + TinNhanClient: aria-label TinNhanClient đều
 * tĩnh, còn cột Tiêu đề tin (cả tin chờ xử lý lẫn tin đã gửi)
 * ghép fmt(r.Title) trần — tiêu đề rỗng hiện "—", tiêu đề đệm
 * khoảng trắng (cột char) lọt nguyên văn. Ô bảng khác qua
 * cellValueNode đã có sr-only "Không có dữ liệu" nên giữ nguyên
 * như vòng 55–56.
 * Assertion cũ cần parent cập nhật: mrqc-r56-s2-ui.test.ts ghim
 * aria-label loại/mẫu dạng nameLabel(firstNonBlank(…)) (loại 2
 * chỗ, mẫu 2 chỗ); dot1969-mrqc-residual.test.ts ghim
 * firstNonBlank(node.type.Bllxmc, …)/firstNonBlank(tpl.Mbmc, …)
 * còn trong BllxTree; mrqc-r27-s3-a11y.test.ts ghim
 * cellValueNode(fmt(r.Title)) ở TinNhanClient.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const tree = read('src/components/BllxTree.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');

describe('MRQC r57 S2 — BllxTree hết nhãn trùng MÃ (MÃ), TinNhanClient tiêu đề fallback có dấu', () => {
  it('nút xem chi tiết mẫu (đã ghép + chưa ghép): tên rỗng hiện fallback, mã chỉ hiện một lần trong ngoặc', () => {
    const label =
      "aria-label={`${nameLabel(tpl.Mbmc, '(không rõ tên mẫu bệnh án)')} (${nameLabel(tpl.Mbbm, 'không rõ mã mẫu')}) — xem chi tiết mẫu`}";
    expect(tree.split(label).length - 1).toBe(2);
    expect(tree).not.toContain('nameLabel(firstNonBlank(tpl.Mbmc');
    expect(tree).not.toContain('firstNonBlank(tpl.Mbmc, tpl.Mbbm)');
  });

  it('nút mở/thu + xem chi tiết loại dùng typeLabel: tên rỗng hiện fallback kèm mã như nhãn nhìn thấy', () => {
    expect(tree).toContain(
      "aria-label={`${isOpen ? 'Thu gọn' : 'Mở rộng'} loại ${typeLabel(node.type)}`}",
    );
    expect(tree).toContain(
      'aria-label={`${typeLabel(node.type)} — xem chi tiết loại`}',
    );
    expect(tree).not.toContain('firstNonBlank(node.type.Bllxmc');
  });

  it('TinNhanClient có nameLabel như BllxTree: gạch trần thành fallback, giá trị thật trim đệm', () => {
    expect(tinNhan).toContain('function nameLabel(v: unknown, fallback: string): string {');
    expect(tinNhan).toContain("return text === '—' ? fallback : text.trim();");
  });

  it('cột Tiêu đề tin chờ xử lý + tin đã gửi dùng nameLabel fallback có dấu, không fmt trần', () => {
    const cell =
      "{ key: 'title', header: 'Tiêu đề', render: (r: Row) => cellValueNode(nameLabel(r.Title, '(không rõ tiêu đề)')) }";
    expect(tinNhan.split(cell).length - 1).toBe(2);
    expect(tinNhan).not.toContain('cellValueNode(fmt(r.Title))');
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    for (const src of [tree, tinNhan]) {
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
  });
});
