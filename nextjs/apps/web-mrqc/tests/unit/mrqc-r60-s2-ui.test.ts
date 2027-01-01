import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 60 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar), nền 10e48d37b.
 * Residual vòng 53–59: ChamDiemClient (Mã/Tên hạng mục, Điểm trừ
 * mỗi lỗi, Ghi chú) và HangMucClient (Mã/Tên hạng mục, Loại kiểm
 * soát mã lạ, Điểm trừ, Thứ tự, Ghi chú) còn ghép cellValueNode
 * (fmt()) trần — giá trị rỗng/toàn khoảng trắng/sai kiểu hiện
 * "—", giá trị thật đệm khoảng trắng (cột char) lọt nguyên văn
 * chưa trim. Nay mọi ô qua nameLabel(): trim đệm, rỗng hiện
 * fallback tiếng Việt có dấu "(không rõ …)"; mã loại kiểm soát lạ
 * vẫn giữ nguyên mã đã trim, không đổi API/dữ liệu thật.
 * Kèm trim nhất quán: initialZyh đệm khoảng trắng từ URL không
 * còn giữ đệm trong ô Số nhập viện (vòng 42 mới chặn toàn trắng),
 * thông báo lưu điểm nêu loại mẫu/số nhập viện đã trim như dòng
 * đếm/cảnh báo đã tải (HangMuc đã trim từ trước).
 * Assertion cũ cần parent cập nhật: mrqc-r42-s2-ui ghim
 * useState(initialZyh?.trim() ? initialZyh : '01000');
 * mrqc-r48-s2-ui ghim nhánh ": fmt(r.zklx)," của cột Loại kiểm
 * soát; dot1562-mrqc-empty-residual ghim thông báo lưu điểm
 * "(loại mẫu ${saveBllx}, số nhập viện ${saveZyh})" chưa trim.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const cham = read('src/components/ChamDiemClient.tsx');
const hang = read('src/components/HangMucClient.tsx');

describe('MRQC r60 S2 — ChamDiemClient + HangMucClient hết fmt() trần ở ô bảng', () => {
  it('ChamDiemClient: mã/tên/điểm/ghi chú fallback có dấu, trim đệm', () => {
    for (const cell of [
      "{ key: 'code', header: 'Mã hạng mục', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Code, '(không rõ mã hạng mục)'))}</span> }",
      "{ key: 'name', header: 'Tên hạng mục', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Name, '(không rõ tên hạng mục)'))}</span> }",
      "{ key: 'score', header: 'Điểm trừ mỗi lỗi', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Score, '(không rõ điểm trừ mỗi lỗi)'))}</span> }",
      "{ key: 'remark', header: 'Ghi chú', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Remark, '(không rõ ghi chú)'))}</span> }",
    ]) {
      expect(cham).toContain(cell);
    }
    expect(cham).not.toContain('cellValueNode(fmt(');
  });

  it('HangMucClient: mã/tên/điểm/thứ tự/ghi chú fallback có dấu, trim đệm', () => {
    for (const cell of [
      "{ key: 'code', header: 'Mã', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Code, '(không rõ mã hạng mục)'))}</span> }",
      "{ key: 'name', header: 'Tên hạng mục', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Name, '(không rõ tên hạng mục)'))}</span> }",
      "{ key: 'score', header: 'Điểm trừ', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Score, '(không rõ điểm trừ)'))}</span> }",
      "{ key: 'px', header: 'Thứ tự', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Px, '(không rõ thứ tự)'))}</span> }",
      "{ key: 'remark', header: 'Ghi chú', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Remark, '(không rõ ghi chú)'))}</span> }",
    ]) {
      expect(hang).toContain(cell);
    }
    expect(hang).not.toContain('cellValueNode(fmt(');
  });

  it('HangMucClient: loại kiểm soát mã lạ giữ mã đã trim, rỗng hiện fallback thay "—" trần', () => {
    expect(hang).toContain(": nameLabel(r.zklx, '(không rõ loại kiểm soát)'),");
    expect(hang).not.toContain(': fmt(r.zklx),');
    // Nhãn 1/2 đã có từ trước giữ nguyên.
    expect(hang).toContain("? '1 — Loại bệnh án'");
    expect(hang).toContain("? '2 — Mẫu bệnh án'");
  });

  it('nameLabel hai component: rỗng/sai kiểu (fmt trả "—") thành fallback, thật thì trim', () => {
    for (const src of [cham, hang]) {
      expect(src).toContain(
        "function nameLabel(v: unknown, fallback: string): string {\n  const text = fmt(v);\n  return text === '—' ? fallback : text.trim();\n}",
      );
    }
  });

  it('ChamDiemClient: initialZyh đệm khoảng trắng trim trước khi vào ô, toàn trắng vẫn mặc định 01000', () => {
    expect(cham).toContain("useState(initialZyh?.trim() ? initialZyh.trim() : '01000')");
    expect(cham).not.toContain("useState(initialZyh?.trim() ? initialZyh : '01000')");
  });

  it('ChamDiemClient: thông báo lưu điểm nêu loại mẫu/số nhập viện đã trim', () => {
    expect(cham).toContain(
      '(loại mẫu ${trimmedCode(saveBllx)}, số nhập viện ${trimmedCode(saveZyh)})',
    );
    expect(cham).not.toContain('(loại mẫu ${saveBllx}, số nhập viện ${saveZyh})');
    // Đích ghi API giữ nguyên loadedFor, không đổi nghiệp vụ.
    expect(cham).toContain('body: JSON.stringify({ entity, bllx: saveBllx, blmc, zyh: saveZyh }),');
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    for (const src of [cham, hang]) {
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
  });
});
