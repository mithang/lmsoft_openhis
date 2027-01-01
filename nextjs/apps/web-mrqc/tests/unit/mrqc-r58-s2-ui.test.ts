import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 58 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar, content full-screen), nền 352f9272b.
 * Residual vòng 57: ngoài cột Tiêu đề, các ô bảng còn lại của
 * TinNhanClient (Người nhận/Bệnh nhân/Nội dung phản hồi/Trạng
 * thái tin chờ xử lý; Nhóm/Người gửi/Người nhận/Trạng thái tin
 * đã gửi) và dòng chi tiết BllxTree (mẫu + loại) còn ghép fmt()
 * trần — giá trị rỗng/toàn khoảng trắng/sai kiểu hiện "—", giá
 * trị thật đệm khoảng trắng (cột char) lọt nguyên văn. Nay mọi ô
 * qua nameLabel(): trim đệm, rỗng hiện fallback tiếng Việt có
 * dấu nhất quán với tiêu đề vòng 57; mã trạng thái lạ/IsRoot lạ
 * vẫn giữ nguyên mã đã trim, không đổi API/dữ liệu thật. Ô Thời
 * gian tạo nhóm qua formatCellValue (không phải fmt trần) giữ
 * nguyên.
 * Assertion cũ cần parent cập nhật: dot1415-mrqc-tech-display
 * ghim fmt(selectedTemplate.Mbbm) còn trong BllxTree;
 * mrqc-r27-s3-a11y ghim cellValueNode(fmt(firstNonBlank(
 * r.GroupName, r.GroupTag))) và nhánh bệnh nhân
 * if (fmt(p.xm) === '—' && fmt(p.jzh) === '—') ở TinNhanClient.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const tree = read('src/components/BllxTree.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');

describe('MRQC r58 S2 — ô bảng TinNhanClient + chi tiết BllxTree hết fmt() trần', () => {
  it('tin chờ xử lý: Người nhận/Nội dung phản hồi fallback có dấu, trim đệm', () => {
    expect(tinNhan).toContain(
      "{ key: 'recipient', header: 'Người nhận', render: (r: Row) => cellValueNode(nameLabel(r.Recipient, '(không rõ người nhận)')) }",
    );
    expect(tinNhan).toContain(
      "return cellValueNode(nameLabel(p ? p.fknr : r.Content, '(không rõ nội dung phản hồi)'));",
    );
    expect(tinNhan).not.toContain('cellValueNode(fmt(r.Recipient))');
    expect(tinNhan).not.toContain('fmt(p.fknr)');
    expect(tinNhan).not.toContain('fmt(r.Content)');
  });

  it('tin chờ xử lý: Bệnh nhân rỗng cả tên lẫn số nhập viện hiện fallback, thiếu một phần hiện fallback phần đó', () => {
    expect(tinNhan).toContain("if (!p) return cellValueNode('(không rõ bệnh nhân)');");
    expect(tinNhan).toContain(
      "if (fmt(p.xm) === '—' && fmt(p.jzh) === '—') return cellValueNode('(không rõ bệnh nhân)');",
    );
    expect(tinNhan).toContain(
      "return <>{cellValueNode(nameLabel(p.xm, '(không rõ họ tên)'))} ({cellValueNode(nameLabel(p.jzh, 'không rõ số nhập viện'))})</>;",
    );
    expect(tinNhan).not.toContain('cellValueNode(fmt(p.xm))');
    expect(tinNhan).not.toContain('cellValueNode(fmt(p.jzh))');
  });

  it('tin đã gửi: Nhóm/Người gửi/Người nhận fallback có dấu, trim đệm', () => {
    expect(tinNhan).toContain(
      "{ key: 'group', header: 'Nhóm', render: (r: Row) => cellValueNode(nameLabel(firstNonBlank(r.GroupName, r.GroupTag), '(không rõ nhóm)')) }",
    );
    expect(tinNhan).toContain(
      "{ key: 'from', header: 'Người gửi', render: (r: Row) => cellValueNode(nameLabel(r.SendFrom, '(không rõ người gửi)')) }",
    );
    // Người nhận xuất hiện ở cả hai bảng.
    expect(
      tinNhan.split("cellValueNode(nameLabel(r.Recipient, '(không rõ người nhận)'))").length - 1,
    ).toBe(2);
    expect(tinNhan).not.toContain('fmt(firstNonBlank(r.GroupName, r.GroupTag))');
    expect(tinNhan).not.toContain('cellValueNode(fmt(r.SendFrom))');
  });

  it('Trạng thái hai bảng: mã đã biết hiện nhãn, mã lạ giữ mã đã trim, rỗng hiện fallback', () => {
    const cell =
      "{ key: 'stu', header: 'Trạng thái', render: (r: Row) => cellValueNode(NOTICE_STU[trimmedCode(r.NoticeStu)] ?? nameLabel(r.NoticeStu, '(không rõ trạng thái)')) }";
    expect(tinNhan.split(cell).length - 1).toBe(2);
    expect(tinNhan).not.toContain('?? fmt(r.NoticeStu)');
  });

  it('chi tiết mẫu BllxTree: năm dòng qua nameLabel fallback có dấu, không fmt trần', () => {
    for (const row of [
      "['Tên mẫu', nameLabel(selectedTemplate.Mbmc, '(không rõ tên mẫu bệnh án)')]",
      "['Mã mẫu', nameLabel(selectedTemplate.Mbbm, '(không rõ mã mẫu)')]",
      "['Loại bệnh án', nameLabel(selectedTemplate.Bllxmc, '(không rõ tên loại bệnh án)')]",
      "['Mã loại', nameLabel(selectedTemplate.Bllx, '(không rõ mã loại)')]",
      "['Đường dẫn mẫu', nameLabel(selectedTemplate.Mblj, '(không rõ đường dẫn mẫu)')]",
    ]) {
      expect(tree).toContain(row);
    }
    expect(tree).not.toContain('fmt(selectedTemplate.');
  });

  it('chi tiết loại BllxTree: tên/mã qua nameLabel; Là gốc 1/0 có nhãn, mã lạ giữ nguyên, rỗng fallback', () => {
    expect(tree).toContain(
      "['Tên loại', nameLabel(selectedType.Bllxmc, '(không rõ tên loại bệnh án)')]",
    );
    expect(tree).toContain("['Mã loại', nameLabel(selectedType.Bllx, '(không rõ mã loại)')]");
    expect(tree).toContain(
      "trimmedCode(selectedType.IsRoot) === '1' ? 'Gốc' : trimmedCode(selectedType.IsRoot) === '0' ? 'Không phải gốc' : nameLabel(selectedType.IsRoot, '(không rõ vị trí trong cây)')",
    );
    expect(tree).not.toContain('fmt(selectedType.');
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
