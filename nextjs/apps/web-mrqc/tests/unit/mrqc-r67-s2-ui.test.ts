import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 67 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar, không gradient/màu mè), nền 998447816.
 * Residual họ nameLabel/gạch trần "-" (vòng 64 chốt "-" là
 * placeholder, vòng 65 ở StaffByDuty/SsoAdminGrids, vòng 66 ở
 * Shell/ToanVanHoSo) còn sót ở ChamDiem/HangMuc/TinNhan:
 * nameLabel chỉ chặn "—" nguyên văn nên "—" đệm khoảng trắng
 * (" — ", cột char hệ gốc) trim thành gạch dài trần và "-"/
 * " - " hiện nguyên gạch ở mọi ô bảng/nhãn dropdown thay
 * fallback tiếng Việt có dấu. Cùng họ, placeholder còn chặn
 * giá trị thật phía sau và thành mã chọn được:
 * - ChamDiem/HangMuc dropdown loại mẫu: Bllx " - " chặn Id thật
 *   trong nhãn "(mã)", Blmc "—"/"-" chặn Mbmc thật; Id "-"
 *   thành option chọn được gửi mã giả, Id placeholder của mẫu
 *   chặn MbId thật.
 * - TinNhan: tên bác sĩ " - " hiện "- (mã)", mã bác sĩ RYDM "-"
 *   thành option gửi tin tới mã giả; GroupName placeholder
 *   chặn GroupTag thật; bệnh nhân xm/jzh đều placeholder đệm
 *   không khớp kiểm fmt() === '—' nên hiện hai fallback rời
 *   thay "(không rõ bệnh nhân)"; CreateTime " - " qua
 *   formatCellValue hiện gạch trần không fallback có dấu.
 * Nay nameLabel trim trước rồi chặn cả "—"/"-", placeholder bỏ
 * qua để hiện giá trị thật đã trim phía sau, mã placeholder
 * không thành option; mã/tên lạ thật giữ nguyên đã trim, không
 * đổi API/dữ liệu thật/logic tải/lưu/gửi. StaffByDuty đã đúng
 * từ vòng 65, chỉ ghim giữ nguyên.
 * Assertion cũ cần parent cập nhật: mrqc-r45-s2-ui ghim nhãn
 * dropdown firstNonBlank(t.Bllx, t.Id) + firstNonBlank(t.Blmc,
 * t.Mbmc) hai component; mrqc-r47-s2-ui + dot1969 ghim nhãn bác
 * sĩ trimmedCode(d.RYXM); mrqc-r58-s2-ui ghim kiểm bệnh nhân
 * fmt(p.xm) === '—' và ô Nhóm nameLabel(firstNonBlank(...));
 * dot1960 ghim firstNonBlank(t.Bllx, t.Id)/firstNonBlank(
 * r.GroupName, r.GroupTag); các test ghim thân nameLabel dạng
 * chỉ chặn "—" của ba component (r45/r47/r57/r58/r60...).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const cham = read('src/components/ChamDiemClient.tsx');
const hang = read('src/components/HangMucClient.tsx');
const tin = read('src/components/TinNhanClient.tsx');
const staff = read('src/components/StaffByDuty.tsx');

const NAME_LABEL =
  "function nameLabel(v: unknown, fallback: string): string {\n  const text = fmt(v).trim();\n  return text === '—' || text === '-' ? fallback : text;\n}";

describe('MRQC r67 S2 — ChamDiem/HangMuc/TinNhan hết gạch trần "-"/"—" đệm', () => {
  it('nameLabel ba component (+ StaffByDuty giữ vòng 65): gạch đệm thành fallback có dấu, thật thì trim', () => {
    for (const src of [cham, hang, tin, staff]) {
      expect(src).toContain(NAME_LABEL);
      expect(src).not.toContain("return text === '—' ? fallback : text.trim();");
    }
    // Ô bảng giữ fallback tiếng Việt có dấu vòng 57–60.
    expect(cham).toContain("nameLabel(r.Name, '(không rõ tên hạng mục)')");
    expect(hang).toContain("nameLabel(r.Remark, '(không rõ ghi chú)')");
    expect(tin).toContain("nameLabel(r.Title, '(không rõ tiêu đề)')");
    expect(staff).toContain("nameLabel(r.StaffName, '(không rõ họ tên)')");
  });

  it('ChamDiem/HangMuc dropdown: placeholder không chặn mã/tên thật, không thành option mã giả', () => {
    for (const src of [cham, hang]) {
      expect(src).toContain("const id = nameLabel(t.Id, '');");
      expect(src).toContain(
        "if (id) opts.push({ value: id, label: `${nameLabel(t.Bllxmc, '(không rõ tên loại mẫu)')} (${nameLabel(t.Bllx, '') || id})` });",
      );
      expect(src).toContain(
        "const id = nameLabel(t.Id, '') || nameLabel(t.MbId, '');\n        if (id) opts.push({ value: id, label: `Mẫu: ${nameLabel(t.Blmc, '') || nameLabel(t.Mbmc, `(không rõ tên mẫu, mã ${id})`)}` });",
      );
      expect(src).not.toContain('firstNonBlank(t.Bllx');
      expect(src).not.toContain('firstNonBlank(t.Blmc');
      expect(src).not.toContain('firstNonBlank(t.Id');
    }
  });

  it('TinNhan dropdown bác sĩ: tên gạch trần thành fallback, mã gạch trần không thành option', () => {
    expect(tin).toContain(
      "value: nameLabel(d.RYDM, ''),\n      label: nameLabel(d.RYXM, '')\n        ? `${nameLabel(d.RYXM, '')} (${nameLabel(d.RYDM, '')})`\n        : `(không rõ tên bác sĩ) (${nameLabel(d.RYDM, '')})`,",
    );
    expect(tin).not.toContain('trimmedCode(d.RYXM)');
    expect(tin).not.toContain('value: d.RYDM');
  });

  it('TinNhan bảng: nhóm/bệnh nhân/thời gian placeholder không chặn giá trị thật/fallback', () => {
    expect(tin).toContain(
      "{ key: 'group', header: 'Nhóm', render: (r: Row) => cellValueNode(nameLabel(r.GroupName, '') || nameLabel(r.GroupTag, '(không rõ nhóm)')) }",
    );
    expect(tin).not.toContain('firstNonBlank(r.GroupName');
    expect(tin).toContain(
      "if (!nameLabel(p.xm, '') && !nameLabel(p.jzh, '')) return cellValueNode('(không rõ bệnh nhân)');",
    );
    expect(tin).not.toContain("fmt(p.xm) === '—'");
    expect(tin).toContain(
      "{ key: 'time', header: 'Thời gian tạo nhóm', render: (r: Row) => cellValueNode(nameLabel(formatCellValue(r.CreateTime, 'CreateTime'), '(không rõ thời gian tạo nhóm)')) }",
    );
    // Mã trạng thái lạ vẫn giữ nguyên mã đã trim vòng 58.
    expect(tin).toContain("nameLabel(r.NoticeStu, '(không rõ trạng thái)')");
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    for (const src of [cham, hang, tin, staff]) {
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
  });
});
