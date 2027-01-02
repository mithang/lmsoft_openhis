import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 73 — S2 UI mẫu 3, nền 0dee7ba0d. Residual vòng 71:
 * nameLabel gạch trần "-"/" — " còn sót ở DrgGroupForm,
 * UsersClient, trang chủ, thong-tin-ca-nhan (dashAware chỉ chặn
 * "—" đúng một dạng). Nay:
 * - DrgGroupForm: nameLabel/show chặn gạch trần; trạng thái "-"
 *   không còn chú thích "nguyên văn"; thông điệp/chẩn đoán gạch
 *   trần là trống; Index gạch trần lùi "(không rõ số hồ sơ)";
 *   số hồ sơ máy chủ trả "-" không chặn số đã gửi thật.
 * - UsersClient: dashAware nhận cả "-"/" — " đệm; tên gạch trần
 *   trong aria-label thành "Chưa có tên"; tên khoa/tổ chức gạch
 *   trần không chặn mã khoa/mã tổ chức thật phía sau (và ngược
 *   lại mã gạch trần không dính "( - )"); tài khoản gạch trần
 *   không thành liên kết mã "-"; zt gạch trần không thành
 *   "Mã trạng thái -".
 * - Trang chủ: dashAware nhận cả "-"/" — " đệm; mã/tên cách
 *   dùng, mã tra nhanh, loại, hiệu lực gạch trần thành trống
 *   sr-only thay "Mã loại -"/"Mã hiệu lực -".
 * - Thông tin cá nhân: text()/Field nhận gạch trần; tên/mã gạch
 *   trần ở hồ sơ không chặn giá trị phiên thật phía sau; khoa
 *   tên gạch trần hiện mã khoa thật; ngôn ngữ/trạng thái/vai
 *   trò/địa chỉ gạch trần thành fallback có dấu.
 * Mã lạ thật giữ nguyên đã trim; không đổi API/dữ liệu/logic
 * chọn/gửi, không sửa ManageBrowse/BllxTree/DonXinClient/
 * PatientSearch/SysConfigClient (xong vòng 71).
 * Assertion cũ cần parent cập nhật: mrqc-r16 ghim câu "Ô ghi
 * “—” nghĩa là…" (ô nay ghi "(không rõ …)"), mrqc-r50 ghim
 * render Khoa/Tổ chức UsersClient dạng cũ, mrqc-r62 ghim thân
 * show/zdList DrgGroupForm dạng chỉ chặn rỗng, mrqc-r68 ghim
 * thân userDisplayName/nhãn khoa qua text() (nay qua
 * nameLabel), mrqc-r26 ghim dashAware(text(r.account)) (nay
 * dashAware('—') sau nameLabel tài khoản). Đỏ sẵn trên nền
 * (git archive HEAD thư mục tạm): r16×2, r50×2, r62×2.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const drg = read('src/components/DrgGroupForm.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const home = read('src/app/page.tsx');
const personal = read('src/app/thong-tin-ca-nhan/page.tsx');

describe('MRQC r73 S2 — gạch trần còn sót ở bốn khu vực thành fallback có dấu', () => {
  it('DrgGroupForm: nameLabel/show trim rồi chặn cả — và -', () => {
    expect(drg).toContain(
      "const text = v?.trim() ?? '';\n  return text === '' || text === '—' || text === '-' ? fallback : text;",
    );
    expect(drg).toContain("const show = (v: string) => nameLabel(v, '(bộ xử lý không trả mã)');");
    expect(drg).not.toContain("v && v.trim() !== '' ? v.trim() : '(bộ xử lý không trả mã)'");
    // trạng thái gạch trần là không trả trạng thái, không phải nguyên văn
    expect(drg).toContain("if (nameLabel(status, '') === '') return 'Bộ xử lý không trả trạng thái cho hồ sơ này.';");
    // thông điệp gạch trần là thông điệp trống; chẩn đoán gạch trần bị lọc
    expect(drg).toContain("nameLabel(typeof m === 'string' ? m : '', '') !== '' ? m : '— (thông điệp trống)'");
    expect(drg).toContain(".filter((z) => nameLabel(z, '') !== '')");
    // Index gạch trần không thành "Hồ sơ thật -"/"hồ sơ -"
    expect(drg).toContain("`Hồ sơ thật ${nameLabel(r.Index, '(không rõ số hồ sơ)')}`");
    expect(drg).toContain("label={`hồ sơ ${nameLabel(r.Index, '(không rõ số hồ sơ)')}`}");
    expect(drg).not.toContain('r.Index.trim() ? r.Index.trim()');
    // số hồ sơ máy chủ trả gạch trần không chặn số đã gửi thật
    expect(drg).toContain("nameLabel(single.zyh, '') || trimmedCode(submittedZyh) || '(không rõ số hồ sơ)'");
    expect(drg).not.toContain('firstNonBlank(');
    // chú thích bảng hàng loạt khớp ô fallback hiện tại
    expect(drg).toContain('Ô ghi “(không rõ …)” nghĩa là bộ xử lý không trả trạng thái/mã cho hồ sơ đó.');
  });

  it('UsersClient: dashAware/nameLabel chặn gạch trần, tên placeholder không chặn mã thật', () => {
    expect(users).toContain("const trimmed = value.trim();");
    expect(users).toContain("return trimmed === '—' || trimmed === '-' ? (");
    expect(users).toContain(
      "const t = text(v).trim();\n  return t === '—' || t === '-' ? fallback : t;",
    );
    expect(users).toContain("return nameLabel(row.name, 'Chưa có tên');");
    // khoa: tên gạch trần hiện mã thật, mã gạch trần không dính ngoặc
    expect(users).toContain("const deptName = nameLabel(r.departmentName, '');");
    expect(users).toContain("const deptCode = nameLabel(r.departmentCode, '');");
    expect(users).toContain('dashAware(deptName && deptCode ? `${deptName} (${deptCode})` : deptName || deptCode || \'—\')');
    // tổ chức: tên gạch trần/trống hiện mã tổ chức thật
    expect(users).toContain("dashAware(nameLabel(r.organizeName, '') || nameLabel(r.organizeId, '') || '—')");
    // tên nhân viên gạch trần qua dashAware
    expect(users).toContain('{dashAware(nameLabel(r.name, \'—\'))}');
    // tài khoản gạch trần không thành liên kết/aria mã "-"
    expect(users).toContain("const accountCode = nameLabel(r.account, '');");
    expect(users).not.toContain('trimmedCode(r.account) ? (');
    // zt gạch trần không thành "Mã trạng thái -", mã lạ giữ nguyên đã trim
    expect(users).toContain("const zt = nameLabel(r.zt, '');");
    expect(users).toContain("` · ${zt === '1' ? 'Đang dùng' : zt === '0' ? 'Ngừng dùng' : `Mã trạng thái ${zt}`}`");
    // nhãn khoa đã lọc: tên gạch trần chỉ hiện mã khoa
    expect(users).toContain("const foundName = nameLabel(found.name, '');");
    expect(users).toContain("{nameLabel(d.name, '') ? `${nameLabel(d.name, '')} (${d.code})` : d.code}");
  });

  it('trang chủ: dashAware chặn gạch trần, loại/hiệu lực gạch trần thành trống', () => {
    expect(home).toContain("const trimmed = value.trim();");
    expect(home).toContain("return trimmed === '—' || trimmed === '-' ? (");
    // chuẩn hóa ở bước map: gạch trần như rỗng cho mọi cột cách dùng
    expect(home).toContain("const clean = (v: string | null | undefined) => {");
    expect(home).toContain("return t === '' || t === '—' || t === '-' ? undefined : t;");
    expect(home).toContain("yfCode: clean(r.yfCode) ?? '—',");
    expect(home).toContain("yfmc: clean(r.yfmc) ?? '—',");
    expect(home).toContain('py: clean(r.py),');
    expect(home).toContain('yplx: clean(r.yplx),');
    expect(home).toContain('zt: clean(r.zt),');
    // tên chào gạch trần không chặn mã tài khoản thật
    expect(home).toContain("const greetingName = clean(operator.userName) ?? clean(operator.userCode) ?? '';");
  });

  it('thông tin cá nhân: text/Field chặn gạch trần, placeholder không chặn giá trị thật', () => {
    expect(personal).toContain(
      "const t = (v ?? '').trim();\n  return t === '' || t === '—' || t === '-' ? '—' : t;",
    );
    expect(personal).toContain(
      "const t = (v ?? '').trim();\n  return t === '' || t === '—' || t === '-' ? fallback : t;",
    );
    // khoa: tên gạch trần hiện mã thật, mã gạch trần không dính ngoặc
    expect(personal).toContain("const departmentName = nameLabel(profile?.departmentName, '');");
    expect(personal).toContain("nameLabel(profile?.departmentCode, '') || nameLabel(operator.departmentCode, '')");
    // tên cơ sở gạch trần không chặn tên cơ sở hồ sơ thật
    expect(personal).toContain("nameLabel(matchedOrg?.name, '') || nameLabel(profile?.organizeName, '')");
    // hồ sơ gạch trần không chặn danh tính phiên thật phía sau
    expect(personal).toContain("nameLabel(profile?.account, '') || account");
    expect(personal).toContain("nameLabel(profile?.name, '') || nameLabel(operator.userName, '')");
    expect(personal).toContain("nameLabel(profile?.gh, '') || nameLabel(operator.rygh, '')");
    // ngôn ngữ/trạng thái gạch trần thành trống, mã lạ giữ nguyên
    expect(personal).toContain("const languageCode = nameLabel(profile?.languageType, '');");
    expect(personal).toContain("const zt = nameLabel(profile?.zt != null ? String(profile.zt) : '', '');");
    // vai trò gạch trần thành fallback, mã vai trò gạch trần bị bỏ
    expect(personal).toContain("{nameLabel(r.name, '(không rõ tên vai trò)')}");
    expect(personal).toContain("nameLabel(r.code, '') ? <span");
    // địa chỉ đăng nhập gạch trần không hiện thành địa chỉ "-"
    expect(personal).toContain("nameLabel(operator.loginIPAddress, '') ? (");
  });
});
