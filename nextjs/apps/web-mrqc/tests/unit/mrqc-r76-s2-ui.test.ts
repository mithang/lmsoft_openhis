import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 76 — S2 UI mẫu 3, nền 5a8dbeb9e. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ), review 76/100. Residual họ
 * nameLabel vòng 75 (SysConfigClient bị loại trừ vòng đó):
 * - SysConfigClient: error tải/lưu + message lưu gạch trần
 *   "-"/" — " (cột char đệm) qua kiểm trim() cũ thành alert/
 *   thông báo gạch trần — nay qua nameLabel lùi fallback tiếng
 *   Việt có dấu kèm HTTP (tải/lưu), thông điệp thật giữ nguyên
 *   đã trim, sai kiểu thành fallback như kiểm typeof cũ
 *   (nameLabel nhận string|null|undefined, json đã ép kiểu).
 * - SysConfigClient mã cấu hình "-" / " — " qua trimmedCode ||
 *   fallback hiện gạch trần ở chữ nút + tên truy cập — nay qua
 *   nameLabel như các ô còn lại của bảng.
 * - DonXinClient/PatientSearch: ô ngày còn formatCellValue trần
 *   (fmt() thật sự cuối cùng) — ngày "-"/đệm hiện gạch trần, rỗng
 *   hiện "—" thay nhãn "(không rõ …)" có dấu như SysConfig/
 *   TinNhan/SsoAdminGrids — nay qua nameLabel.
 * Không đổi API/dữ liệu/logic chọn-gửi, không sửa
 * globals/Shell/docs/lib. Assertion cũ cần parent cập nhật
 * (đỏ mới đúng 3): mrqc-r48-s2 ghim mã SysConfig dạng
 * trimmedCode, mrqc-r61-s2 ghim ô ngày DonXin/PatientSearch
 * dạng formatCellValue trần, mrqc-r51-s3 ghim aria-label mã
 * SysConfig dạng trimmedCode. Regression họ S2 (66 file):
 * 117 đỏ/343 xanh; nền 5a8dbeb9e git archive thư mục tạm cùng
 * bộ trừ test này (65 file): 115 đỏ/342 xanh — chênh đúng
 * 2 đỏ mới trong họ S2 + 3 xanh của test này, 115 còn lại đỏ
 * sẵn; r51-s3 đỏ mới 1 như trên, sys-config-dot160 xanh.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const sys = read('src/components/SysConfigClient.tsx');
const don = read('src/components/DonXinClient.tsx');
const patient = read('src/components/PatientSearch.tsx');

describe('MRQC r76 S2 — SysConfigClient thông điệp/mã gạch trần + ô ngày fmt trần thành fallback có dấu', () => {
  it('SysConfigClient: error tải/lưu + message lưu gạch trần lùi fallback có dấu kèm HTTP', () => {
    expect(sys).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được cấu hình hệ thống (HTTP ${res.status})`));",
    );
    expect(sys).toContain(
      "throw new Error(nameLabel(json?.error, `Không lưu được cấu hình (HTTP ${res.status})`));",
    );
    expect(sys).toContain("setMsg(nameLabel(json.message, 'Đã cập nhật cấu hình hệ thống'));");
    expect(sys).not.toContain('json.error.trim()');
    expect(sys).not.toContain('json.message.trim()');
    expect(sys).not.toContain('máy chủ trả HTTP');
  });

  it('SysConfigClient: mã gạch trần/đệm thành nhãn không rõ ở chữ nút + tên truy cập', () => {
    expect(sys).toContain(
      "aria-label={`${nameLabel(row.Code, '(không rõ mã cấu hình)')} — chọn cấu hình này để sửa`}",
    );
    expect(sys).toContain("{nameLabel(row.Code, '(không rõ mã cấu hình)')}");
    expect(sys).not.toContain("trimmedCode(row.Code) || '(không rõ mã cấu hình)'");
  });

  it('DonXinClient/PatientSearch: ô ngày qua nameLabel thay formatCellValue trần', () => {
    expect(don).toContain(
      "cellValueNode(nameLabel(formatCellValue(r.ApplyDate ?? '', 'ApplyDate'), '(không rõ thời gian đăng ký)'))",
    );
    expect(don).toContain(
      "cellValueNode(nameLabel(formatCellValue(r.ApprovalDate ?? '', 'ApprovalDate'), '(không rõ thời gian phê duyệt)'))",
    );
    expect(patient).toContain(
      "cellValueNode(nameLabel(formatCellValue(r.Ryrq ?? '', 'Ryrq'), '(không rõ ngày nhập viện)'))",
    );
    expect(don).not.toContain("cellValueNode(formatCellValue(r.ApplyDate");
    expect(don).not.toContain("cellValueNode(formatCellValue(r.ApprovalDate");
    expect(patient).not.toContain("cellValueNode(formatCellValue(r.Ryrq");
  });
});
