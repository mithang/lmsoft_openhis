import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 62 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar), nền c9d65633b.
 * Residual vòng 56–61: ManageBrowse (khung duyệt dùng chung nhiều
 * trang) còn fmt() trần qua formatCellValue — giá trị thật đệm
 * khoảng trắng (cột char) lọt nguyên văn, mã đệm (" 1 ") trượt
 * bảng map nên hiện mã trần thay nhãn "Gốc"/"Đã gửi", ô rỗng hiện
 * "—" trần. SysConfigClient text() và DrgGroupForm cellText()/
 * show() cùng lớp: chưa trim, rỗng hiện "—". Nay mọi ô qua
 * nameLabel(): trim đệm, rỗng/sai kiểu hiện fallback tiếng Việt
 * có dấu "(không rõ …)" (ManageBrowse suy từ nhãn cột), mã lạ giữ
 * nguyên mã đã trim, không đổi API/dữ liệu thật; bấm dòng cấu
 * hình vẫn điền giá trị gốc nguyên văn vào biểu mẫu sửa.
 * Assertion cũ cần parent cập nhật: mrqc-r51-s2-ui ghim hậu tố
 * " (không rõ thông tin dòng)" sau dấu gạch ở tiêu đề chi tiết
 * ManageBrowse; mrqc-r55-s3-a11y ghim
 * "return s === '—' ? '(không rõ thông tin dòng)' : s;" của
 * rowLabel; mrqc-r27-s3-a11y + mrqc-r37-s2-ui ghim
 * cellValueNode(text(row.Name)) và mrqc-r32-s2-ui ghim
 * cellValueNode(text(row.Value)) của SysConfigClient;
 * mrqc-r16-s2-ui/mrqc-r29-s2-browse-drg/mrqc-r32-s2-ui/
 * mrqc-r38-s2-ui/mrqc-r40-s2-ui/mrqc-r44-s2-ui ghim các
 * cellText(...) một tham số của DrgGroupForm; dot1599 ghim
 * "— (bộ xử lý không trả mã)".
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const manage = read('src/components/ManageBrowse.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const drg = read('src/components/DrgGroupForm.tsx');

describe('MRQC r62 S2 — ManageBrowse/SysConfig/DRG hết fmt trần chưa trim/fallback', () => {
  it('ManageBrowse: nameLabel trim đệm, rỗng/sai kiểu thành fallback, mã lạ giữ nguyên đã trim', () => {
    expect(manage).toContain(
      "function nameLabel(v: unknown, fallback: string, key?: string): string {\n  const text = fmt(v, key).trim();\n  return text === '—' || text === '' ? fallback : text;\n}",
    );
    // Fallback suy từ nhãn cột, hạ chữ đầu: "Họ tên" -> "(không rõ họ tên)".
    expect(manage).toContain(
      "return label ? `(không rõ ${label.charAt(0).toLowerCase()}${label.slice(1)})` : '(không rõ thông tin)';",
    );
    // Nhiều field: từng phần trim, phần rỗng bị loại trước khi nối.
    expect(manage).toContain(
      "const parts = cell.fields.map((f) => nameLabel(row[f], '', f)).filter((p) => p !== '');",
    );
    expect(manage).toContain("s = nameLabel(row[cell.field], '', cell.field);");
    // Map tra trên mã đã trim (" 1 " -> "Gốc"), mã lạ giữ nguyên.
    expect(manage).toContain('if (cell.map && s) s = cell.map[s] ?? s;');
    expect(manage).toContain('return s || cellFallback(cell);');
    expect(manage).not.toContain('cell.fields.map((f) => fmt(row[f], f))');
    expect(manage).not.toContain('s = fmt(row[cell.field], cell.field);');
  });

  it('ManageBrowse: nhãn dòng/tiêu đề chi tiết dùng fallback theo nhãn cột, không dấu gạch trần', () => {
    expect(manage).toContain(
      "return columns[0] ? cellText(row, columns[0]) : '(không rõ thông tin dòng)';",
    );
    expect(manage).not.toContain("return s === '—' ? '(không rõ thông tin dòng)' : s;");
    expect(manage).not.toContain("cellText(selected, columns[0]) === '—'");
    // Ô bảng/chi tiết vẫn bọc chống tràn chuỗi liền.
    expect(manage).toContain('{cellValueNode(cellText(selected, d))}');
    expect(manage).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });

  it('SysConfigClient: tên/giá trị/ghi chú/người sửa/thời gian fallback có dấu, trim đệm', () => {
    expect(sysConfig).toContain(
      "function nameLabel(v: string | null | undefined, fallback: string): string {\n  const text = v?.trim() ?? '';\n  return text === '' || text === '—' ? fallback : text;\n}",
    );
    for (const cell of [
      "<td className=\"break-words px-3 py-2\">{cellValueNode(nameLabel(row.Name, '(không rõ tên cấu hình)'))}</td>",
      "<td className=\"max-w-[240px] break-words [overflow-wrap:anywhere] px-3 py-2\">{cellValueNode(nameLabel(row.Value, '(không rõ giá trị)'))}</td>",
      "<td className=\"break-words [overflow-wrap:anywhere] px-3 py-2\">{cellValueNode(nameLabel(row.Memo, '(không rõ ghi chú)'))}</td>",
      "<td className=\"break-words [overflow-wrap:anywhere] px-3 py-2\">{cellValueNode(nameLabel(row.LastModifierCode, '(không rõ mã người sửa cuối)'))}</td>",
      "{cellValueNode(nameLabel(formatCellValue(row.LastModifyTime ?? '', 'lastModifyTime'), '(không rõ thời gian sửa cuối)'))}",
    ]) {
      expect(sysConfig).toContain(cell);
    }
    expect(sysConfig).not.toContain('cellValueNode(text(');
    // Chỉ hiển thị trim — bấm dòng vẫn điền giá trị gốc nguyên văn.
    expect(sysConfig).toContain("setValue(row.Value ?? '')");
  });

  it('DrgGroupForm: trạng thái/mã/ô đầu vào fallback có dấu, trim đệm, mã lạ giữ nguyên', () => {
    expect(drg).toContain(
      "const nameLabel = (v: string, fallback: string) => (v && v.trim() !== '' ? v.trim() : fallback);",
    );
    for (const cell of [
      "{nameLabel(single.result.status, '(không rõ trạng thái)')} — {statusNote(single.result.status)}",
      "{nameLabel(single.input.gender, '(không rõ giới tính)')}",
      "{nameLabel(single.input.dept, '(không rõ khoa)')}",
      "{nameLabel(single.input.zdList.map((z) => z.trim()).filter((z) => z !== '').join(', '), '(không rõ chẩn đoán)')}",
      "{nameLabel(r.Index, '(không rõ thứ tự)')}",
      "{nameLabel(r.status, '(không rõ trạng thái)')}",
      "{nameLabel(r.mdc, '(không rõ mã MDC)')}",
      "{nameLabel(r.adrg, '(không rõ mã ADRG)')}",
      "{nameLabel(r.drg, '(không rõ mã DRG)')}",
    ]) {
      expect(drg).toContain(cell);
    }
    expect(drg).not.toContain('cellText(');
    // Thẻ mã MDC/ADRG/DRG: trim + fallback, không dấu gạch trần.
    expect(drg).toContain(
      "const show = (v: string) => (v && v.trim() !== '' ? v.trim() : '(bộ xử lý không trả mã)');",
    );
    // Trạng thái đệm vẫn khớp chú thích tiếng Việt đã biết.
    expect(drg).toContain("if (status.trim() === '分组成功')");
    expect(drg).toContain("if (status.trim() === '无法入组')");
    // Số hồ sơ đệm không lọt nguyên văn vào dòng kết quả/thông báo.
    expect(drg).toContain('trimmedCode(firstNonBlank(single.zyh, submittedZyh))');
    expect(drg).not.toContain('String(firstNonBlank(single.zyh, submittedZyh)');
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    for (const src of [manage, sysConfig, drg]) {
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
  });
});
