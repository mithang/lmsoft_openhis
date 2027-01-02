import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 71 — S2 UI mẫu 3 (trắng, một xanh #003087, không
 * gradient/màu mè), nền be8c9c579. Residual họ nameLabel/gạch
 * trần "-" (vòng 64 chốt "-" là placeholder, vòng 65–67 phủ
 * StaffByDuty/SsoAdminGrids/Shell/ToanVanHoSo/ChamDiem/HangMuc/
 * TinNhan) còn sót ở năm component:
 * - BllxTree/DonXinClient/PatientSearch: nameLabel so fmt() chưa
 *   trim với "—" nên " — " (cột char đệm) trim thành gạch dài
 *   trần và "-"/" - " hiện nguyên gạch ở ô bảng/chi tiết/aria-
 *   label thay fallback tiếng Việt có dấu; nhãn nút loại/mẫu
 *   BllxTree (typeLabel/templateLabel) kiểm fmt() === '—' trực
 *   tiếp nên tên "-" thành nhãn "-" / "- (mã)".
 * - ManageBrowse/SysConfigClient: nameLabel đã trim nhưng chưa
 *   chặn "-" nên ô tra cứu/chi tiết và ô cấu hình hiện gạch
 *   trần thay fallback theo nhãn cột/ô.
 * - DonXinClient/PatientSearch: tên placeholder "-"/" — " qua
 *   firstNonBlank chặn mã thật phía sau (khoa/bác sĩ/người phê
 *   duyệt, giường/khoa/bác sĩ) — hiện gạch dù có mã.
 * Nay nameLabel trim trước rồi chặn cả "—"/"-", placeholder bỏ
 * qua để hiện giá trị thật đã trim phía sau; giá trị/mã lạ thật
 * giữ nguyên đã trim, không đổi API/dữ liệu/logic chọn/gửi.
 * SysConfig chỉ đổi hiển thị: bấm dòng vẫn điền giá trị gốc
 * nguyên văn (kể cả "-" nếu là giá trị cấu hình thật).
 * Assertion cũ cần parent cập nhật: mrqc-r54/r56/r61 ghim thân
 * nameLabel dạng chỉ chặn "—" (PatientSearch/BllxTree/DonXin),
 * mrqc-r55/r61 ghim ô firstNonBlank(...) PatientSearch/DonXin,
 * mrqc-r62 ghim thân nameLabel ManageBrowse/SysConfig; các lỗi
 * r57–r60/r63 trong regression là assertion cũ từ vòng 63–67,
 * không do slice này. Residual: DrgGroupForm nameLabel/show và
 * UsersClient displayName/trang chủ/thông-tin-ca-nhan dashAware
 * vẫn chỉ chặn "—" — cụm vòng sau.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const bllx = read('src/components/BllxTree.tsx');
const don = read('src/components/DonXinClient.tsx');
const patient = read('src/components/PatientSearch.tsx');
const browse = read('src/components/ManageBrowse.tsx');
const sys = read('src/components/SysConfigClient.tsx');

describe('MRQC r71 S2 — gạch trần còn sót ở năm component thành fallback có dấu', () => {
  it('BllxTree/DonXin/PatientSearch: nameLabel trim rồi chặn cả — và -', () => {
    for (const src of [bllx, don, patient]) {
      expect(src).toContain(
        "const text = fmt(v).trim();\n  return text === '—' || text === '-' ? fallback : text;",
      );
      expect(src).not.toContain("return text === '—' ? fallback : text.trim();");
    }
  });

  it('BllxTree: nhãn nút loại/mẫu qua nameLabel, tên gạch trần kèm mã thật', () => {
    expect(bllx).toContain("const name = nameLabel(type.Bllxmc, '');");
    expect(bllx).toContain("const name = nameLabel(tpl.Mbmc, '');");
    expect(bllx).not.toContain("if (fmt(type.Bllxmc) === '—')");
    expect(bllx).not.toContain("if (fmt(tpl.Mbmc) === '—')");
    // mã gạch trần không dính vào nhãn/dòng Mã loại
    expect(bllx).toContain("const code = nameLabel(trimmedCode(type.Bllx), '');");
    expect(bllx).toContain("const code = nameLabel(trimmedCode(tpl.Mbbm), '');");
    expect(bllx).toContain("Mã loại {nameLabel(trimmedCode(node.type.Bllx), '(không rõ mã loại)')}");
  });

  it('ManageBrowse/SysConfig: nameLabel chặn thêm gạch ngắn trần', () => {
    expect(browse).toContain("return text === '—' || text === '-' || text === '' ? fallback : text;");
    expect(sys).toContain("return text === '' || text === '—' || text === '-' ? fallback : text;");
  });

  it('DonXin: tên placeholder bỏ qua, hiện mã khoa/bác sĩ/người phê duyệt thật', () => {
    expect(don).toContain("nameLabel(r.ApplyDeptName, '') || nameLabel(r.ApplyDept, '(không rõ khoa đăng ký)')");
    expect(don).toContain("nameLabel(r.ApplyDoctorName, '') || nameLabel(r.ApplyDoctor, '(không rõ bác sĩ đăng ký)')");
    expect(don).toContain("nameLabel(r.ApproverName, '') || nameLabel(r.Approver, '(không rõ người phê duyệt)')");
    expect(don).not.toContain('firstNonBlank(');
  });

  it('PatientSearch: tên placeholder bỏ qua, hiện mã giường/khoa/bác sĩ thật', () => {
    expect(patient).toContain("nameLabel(r.BedName, '') || nameLabel(r.BedCode, '(không rõ số giường)')");
    expect(patient).toContain("nameLabel(r.DeptName, '') || nameLabel(r.DeptCode, '(không rõ khoa)')");
    expect(patient).toContain("nameLabel(selected.DeptName, '') || nameLabel(selected.DeptCode, '(không rõ khoa)')");
    expect(patient).toContain("nameLabel(selected.BedName, '') || nameLabel(selected.BedCode, '(không rõ giường)')");
    expect(patient).toContain("nameLabel(selected.ZYYS, '') || nameLabel(selected.RyysGh, '(không rõ bác sĩ)')");
    expect(patient).not.toContain('firstNonBlank(');
  });
});
