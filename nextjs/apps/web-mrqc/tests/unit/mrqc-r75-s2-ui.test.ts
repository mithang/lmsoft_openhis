import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 75 — S2 UI mẫu 3, nền 62a153a86. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ), review 75/100. Residual họ
 * nameLabel vòng 74: thông điệp máy chủ gạch trần "-"/" — "
 * (cột char đệm) đã chặn ở ChamDiem/HangMuc/TinNhan/BllxTree/
 * HangMucTypes nhưng còn lọt ở component chưa phủ, qua kiểm
 * trim() cũ thành alert/thông báo gạch trần:
 * - DonXin (tải đơn/chi tiết hạng mục/phê duyệt error+message),
 *   DrgGroupForm (404/nhóm đơn/nhóm hàng loạt), LoginForm,
 *   ManageBrowse, OrgSwitchList, PatientSearch, SsoAdminGrids,
 *   StaffByDuty — nay qua nameLabel lùi fallback tiếng Việt có
 *   dấu sẵn có (kèm HTTP khi tải), thông điệp thật giữ nguyên
 *   đã trim, sai kiểu thành fallback như kiểm typeof cũ.
 * - ToanVanHoSo: body.error dùng `||` nên gạch trần/đệm hiện
 *   nguyên — nay qua nameLabel như trên.
 * - DonXin danh mục hạng mục: Type/Name/Code gạch trần qua
 *   kiểm trim() hiện nguyên gạch thay nhãn "(không rõ …)" có
 *   dấu sẵn có (r50 chỉ chặn rỗng) — nay qua nameLabel.
 * - OrgSwitchList: tên cơ sở cũ/hỏng trong sessionStorage là
 *   gạch trần hiện "Đã chuyển sang cơ sở: -." (r49 chỉ chặn
 *   toàn khoảng trắng) — nay qua nameLabel như tên rỗng.
 * Không đổi API/dữ liệu/logic chọn-gửi, không sửa
 * SysConfigClient/globals/Shell/docs/lib. Assertion cũ cần
 * parent cập nhật (đỏ mới đúng 5): mrqc-r49-s2 ghim thân
 * sessionStorage OrgSwitch dạng kiểm trim, mrqc-r50-s2 ghim
 * danh mục DonXin dạng kiểm trim, mrqc-r64-s2 ghim throw
 * OrgSwitch dạng kiểm trim, mrqc-r66-s2 ghim chữ ký
 * nameLabel ToanVanHoSo, mrqc-r73-s2 ghim chữ ký nameLabel
 * DrgGroupForm. Regression họ S2 (65 file): 115 đỏ/342 xanh;
 * nền 62a153a86 git archive thư mục tạm cùng bộ trừ test này
 * (64 file): 110 đỏ/342 xanh — chênh đúng 5 đỏ mới trên,
 * 110 còn lại đỏ sẵn. Bộ phụ 9 file liên quan: 15 đỏ/36 xanh
 * giống hệt nền.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const don = read('src/components/DonXinClient.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const login = read('src/components/LoginForm.tsx');
const browse = read('src/components/ManageBrowse.tsx');
const org = read('src/components/OrgSwitchList.tsx');
const patient = read('src/components/PatientSearch.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const toan = read('src/components/ToanVanHoSo.tsx');

describe('MRQC r75 S2 — thông điệp máy chủ gạch trần còn lại thành fallback có dấu', () => {
  it('DonXin: error/message gạch trần lùi fallback, danh mục Type/Name/Code gạch trần thành nhãn không rõ', () => {
    expect(don).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được danh sách đơn xin (HTTP ${res.status})`));",
    );
    expect(don).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được chi tiết hạng mục kiểm soát (HTTP ${res.status})`));",
    );
    expect(don).toContain("throw new Error(nameLabel(json?.error, 'Phê duyệt thất bại'));");
    expect(don).toContain(
      "setMessage(`${nameLabel(json.message, 'Phê duyệt thành công')} (số đơn đã duyệt: ${shbhlist})`);",
    );
    expect(don).toContain("{nameLabel(group.Type, '(không rõ loại hạng mục)')}");
    expect(don).toContain(
      "`${nameLabel(item.Name, '(không rõ tên mục)')} (${nameLabel(item.Code, '(không rõ mã mục)')})`",
    );
    expect(don).not.toContain('json.error.trim()');
    expect(don).not.toContain('json.message.trim()');
    expect(don).not.toContain('group.Type.trim()');
    expect(don).not.toContain('item.Name.trim()');
    expect(don).not.toContain('item.Code.trim()');
  });

  it('DrgGroupForm: error gạch trần lùi fallback, helper chặn sai kiểu như kiểm typeof cũ', () => {
    expect(drg).toContain('setError(nameLabel(json?.error, `Không tìm thấy hồ sơ ${target}`));');
    expect(drg).toContain('setError(nameLabel(json?.error, `Không nhóm được DRG (HTTP ${res.status})`));');
    expect(drg).toContain(
      'setBatchError(nameLabel(json?.error, `Không chạy được nhóm hàng loạt (HTTP ${res.status})`));',
    );
    expect(drg).toContain("const text = typeof v === 'string' ? v.trim() : '';");
    expect(drg).not.toContain('json.error.trim()');
  });

  it('LoginForm/OrgSwitchList: helper nameLabel mới, error gạch trần lùi fallback, tên cơ sở cũ gạch trần bị bỏ', () => {
    expect(login).toContain("setError(nameLabel(json?.error, 'Đăng nhập thất bại'));");
    expect(login).toContain("const text = typeof v === 'string' ? v.trim() : '';");
    expect(login).not.toContain('json.error.trim()');
    expect(org).toContain("throw new Error(nameLabel(json?.error, 'Không chuyển được cơ sở y tế'));");
    expect(org).toContain("const done = nameLabel(name, '');");
    expect(org).toContain('if (done) setDoneName(done);');
    expect(org).not.toContain('json.error.trim()');
    expect(org).not.toContain('name?.trim()');
  });

  it('ManageBrowse/PatientSearch/SsoAdminGrids/StaffByDuty: error gạch trần lùi fallback kèm HTTP', () => {
    expect(browse).toContain(
      "throw new Error(nameLabel(json?.error, `Tải dữ liệu thất bại (HTTP ${res.status})`));",
    );
    expect(patient).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được danh sách hồ sơ (HTTP ${res.status})`));",
    );
    expect(sso).toContain("throw new Error(nameLabel(json?.error, `Không tải được dữ liệu (HTTP ${r.status})`));");
    expect(staff).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được danh sách nhân viên (HTTP ${res.status})`));",
    );
    for (const src of [browse, patient, sso, staff]) expect(src).not.toContain('json.error.trim()');
  });

  it('ToanVanHoSo: body.error gạch trần/đệm qua nameLabel, helper chặn sai kiểu', () => {
    expect(toan).toContain("throw new Error(nameLabel(body?.error, 'Không tải được toàn văn hồ sơ'));");
    expect(toan).toContain("const text = typeof v === 'string' ? v.trim() : '';");
    expect(toan).not.toContain('body?.error ||');
  });
});
