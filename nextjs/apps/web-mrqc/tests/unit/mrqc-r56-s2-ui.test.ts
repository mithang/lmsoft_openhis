import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 56 — S2 UI mẫu 3 (trắng, một xanh #003087, menu ngang,
 * không sidebar, content full-screen), nền 941e91657.
 * Lỗi UI thật còn sót: BllxTree aria-label nút mở/thu loại, xem chi
 * tiết loại và xem chi tiết mẫu (cả mẫu đã ghép lẫn mẫu chưa ghép
 * được vào loại) còn ghép fmt() trần — tên/mã rỗng, toàn khoảng
 * trắng (cột char đệm) hoặc sai kiểu hiện "—" trong tên truy cập
 * ("Thu gọn loại —", "— — xem chi tiết loại", "— (—) — xem chi
 * tiết mẫu"), trình đọc màn hình đọc "gạch ngang" thay vì fallback
 * tiếng Việt có dấu như nhãn nhìn thấy đã sửa vòng 47
 * (typeLabel/templateLabel) và mẫu nameLabel vòng 53–55; tên/mã
 * thật đệm khoảng trắng cũng lọt nguyên văn vào aria-label.
 * Ô chi tiết qua sr-only "Không có dữ liệu" nên giữ nguyên.
 * Assertion cũ cần parent cập nhật: mrqc-r39-s3-a11y.test.ts ghim
 * nguyên văn aria-label fmt() trần của nút chi tiết loại/mẫu
 * (2 chỗ mẫu) — vòng này đổi sang nameLabel nên assertion đó đỏ
 * cho tới khi parent cập nhật theo chuỗi mới dưới đây.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const tree = read('src/components/BllxTree.tsx');

describe('MRQC r56 S2 — BllxTree aria-label fallback tiếng Việt có dấu, không gạch trần', () => {
  it('có nameLabel như ChamDiem/HangMuc/PatientSearch: gạch trần thành fallback, giá trị thật trim đệm', () => {
    expect(tree).toContain('function nameLabel(v: unknown, fallback: string): string {');
    expect(tree).toContain("return text === '—' ? fallback : text.trim();");
  });

  it('nút mở/thu loại + xem chi tiết loại dùng nameLabel cho tên loại', () => {
    expect(tree).toContain(
      "aria-label={`${isOpen ? 'Thu gọn' : 'Mở rộng'} loại ${nameLabel(firstNonBlank(node.type.Bllxmc, node.type.Bllx), '(không rõ tên loại bệnh án)')}`}",
    );
    expect(tree).toContain(
      "aria-label={`${nameLabel(firstNonBlank(node.type.Bllxmc, node.type.Bllx), '(không rõ tên loại bệnh án)')} — xem chi tiết loại`}",
    );
    expect(tree).not.toContain('fmt(firstNonBlank(node.type.Bllxmc');
  });

  it('nút xem chi tiết mẫu (đã ghép + chưa ghép) dùng nameLabel cho tên + mã mẫu', () => {
    const label =
      "aria-label={`${nameLabel(firstNonBlank(tpl.Mbmc, tpl.Mbbm), '(không rõ tên mẫu bệnh án)')} (${nameLabel(tpl.Mbbm, 'không rõ mã mẫu')}) — xem chi tiết mẫu`}";
    expect(tree.split(label).length - 1).toBe(2);
    expect(tree).not.toContain('fmt(firstNonBlank(tpl.Mbmc');
    expect(tree).not.toContain('(${fmt(tpl.Mbbm)})');
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    expect(tree).toContain('bg-white');
    expect(tree).toContain('outline-[#003087]');
    expect(tree).toContain('[overflow-wrap:anywhere]');
    expect(tree).not.toMatch(/linear-gradient|radial-gradient/);
    expect(tree).not.toContain('<aside');
  });
});
