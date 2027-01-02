import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 68/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-68.md tại nền
 * c98efe757: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 68 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 67 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-67.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu, giới hạn bằng
 * chứng toàn văn ZZFAKE (mục 5), ZZFAKE về zero trước production,
 * hồi quy Selector (mục 32/34), nợ live vòng 30 kẹt RAM và vòng 31
 * reboot cắt 21/46 lượt chưa có kết quả bù ghi tại nền, và route
 * sso-adopt/cookie BFF chết/deep link còn nợ hồi quy live, đăng xuất
 * xóa cookie SSO vòng 39, đăng xuất hủy token SSO phía máy chủ vòng 41,
 * cache JWT khóa theo host AuthCenter vòng 42, khóa cache token
 * Manage/MRQC theo host và tài khoản vòng 43, container khóa riêng
 * không có lớp giáp PEM vòng 43, keystore/vault blob trần vòng 44,
 * đăng nhập thành công hủy phiên BFF cũ trình kèm vòng 44, thu hồi
 * token SSO hủy phiên BFF anh em cùng token trong cổng vòng 45,
 * gắn liên kết token SSO cho phiên
 * adopt khi cookie đã ký vòng 46, khóa riêng bech32 trần vòng 46, trần 32
 * phiên liên kết mỗi token SSO vòng 47, khóa khôi phục
 * BitLocker/1Password trần vòng 47, phiên BFF liên cổng chưa hủy chéo, nợ
 * live vòng 44 build fail TS17001 đã sửa ở S7, nợ live vòng 45, nợ live
 * vòng 46, nợ live vòng 47, nợ live vòng 48, nợ live vòng 49, nợ live vòng 50 và nợ live vòng 51
 * chờ web-check vòng 68, fixture Slack vòng 39 đã đổi để qua push
 * protection, số thẻ thanh toán (PAN) trần vòng 48, trần 10.000 token
 * bảng liên kết SSO vòng 48, đăng xuất hủy mọi phiên cùng người trong
 * cổng này vòng 49, IBAN trần vòng 49, nghiên cứu vòng 49 hồ sơ ngoại
 * trú và phòng khám, đăng xuất quét phiên cùng người cả khi token SSO đã
 * mất khỏi Redis vòng 50, URI otpauth-migration cùng PresharedKey/psk
 * trần vòng 50 và nghiên cứu vòng 50 hồ sơ xạ trị ung thư ghi ở residual.
 * token MRQC.API hết hạn hủy cache xin lại thử lại đúng 1 lần vòng 51,
 * verifier mật khẩu SCRAM/SQL Server/ASP.NET cùng storedKey/serverKey
 * vòng 51, nghiên cứu vòng 51 hồ sơ phục hồi chức năng và nợ live vòng 51
 * chờ web-check vòng 68 ghi ở residual 23.
 * Khóa client Redis SSO theo cấu hình hiện tại vòng 52, tắt tự viết
 * hoa/sửa chính tả cho 5 ô mã định danh vòng 52, badge chưa đọc vùng
 * sống luôn mounted và Shell bỏ khai popup menu sai mẫu vòng 52, mã QR
 * Wi-Fi trần vòng 52, nút nhóm menu hiện tại gạch chân Highlight ở
 * forced-colors vòng 52 nhưng selector CSS aria-haspopup vòng 52 còn
 * chết chờ S5 vòng 53 sửa ở residual 25, nghiên cứu vòng 52 hồ sơ chẩn
 * đoán hình ảnh và nợ live vòng 52 chờ web-check vòng 68 ghi ở
 * residual 24.
 * Wrapper token vòng 53 chờ S1 vòng 54 nối caller baseapi/sso-admin/users,
 * aria-label fallback tiếng Việt có dấu vòng 53, nút Thử lại Label-in-Name
 * khi bận vòng 53, tên khóa tài nguyên Azure AccountKey/primaryKey trần
 * vòng 53, selector forced-colors neo aria-expanded vòng 53, nghiên cứu
 * vòng 53 hồ sơ hiến ghép mô bộ phận cơ thể người và nợ live vòng 53 chờ
 * web-check vòng 54 ghi ở residual 26.
 * Khóa client BaseAPI theo BASE_API_URL hiện tại vòng 55, PatientSearch
 * dòng chi tiết hồ sơ fallback tiếng Việt có dấu vòng 55, Label-in-Name
 * nút thử lại ManageBrowse và vùng status StaffByDuty/SysConfig vòng 55,
 * token PASETO trần v1-v4 local/public vòng 55, phản hồi :active khi chạm
 * trên máy không hover được vòng 55, nghiên cứu vòng 55 hồ sơ nhi khoa và
 * nợ live vòng 55 chờ web-check vòng 68 ghi ở residual 28.
 * Guard operator/tổ chức phiên và tổ chức đích trước ghi vai trò vòng 56,
 * BllxTree aria-label nameLabel fallback vòng 56, OrgSwitchList thông báo
 * tiến trình chuyển cơ sở vòng 56, khóa Fernet trần 32 byte urlsafe-base64
 * vòng 56, nút aria-disabled kèm aria-busy giữ con trỏ not-allowed vòng 56,
 * nghiên cứu vòng 56 hồ sơ bệnh truyền nhiễm và báo cáo dịch tễ và nợ live
 * vòng 56 chờ web-check vòng 68 ghi ở residual 29.
 * Đối chiếu danh tính enrich operator BuildLoginStatusOpr vòng 57,
 * BllxTree hết nhãn trùng mã vòng 57, NoticeTabs giữ focus vòng 57,
 * mnemonic BIP39 trần vòng 57, nhãn ô kiểm :active vòng 57, nghiên cứu
 * vòng 57 hồ sơ kiểm thảo tử vong , nợ live vòng 57, nợ live vòng 58, nợ live vòng 59 và nợ live vòng 60 chờ web-check
 * vòng 58 ghi ở residual 30; đường phê duyệt dot1402 chờ xác nhận live.
 * Fixture dot1402 theo withSessionRefresh, token EMR chốt sub_code và hủy
 * token mới hỏng vòng 58, TinNhanClient/BllxTree hết fmt trần vòng 58,
 * UserSelectorClient thông báo xác nhận vòng 58, authority
 * user:password@host thiếu scheme trần vòng 58, nhãn ô kiểm viền
 * hover/focus Highlight forced-colors vòng 58, nghiên cứu vòng 58 hồ sơ
 * phục hồi chức năng ICF SMART tái hòa nhập , nợ live vòng 58, nợ live vòng 59 và nợ live vòng 60 chờ
 * web-check vòng 61 ghi ở residual 31; web-checker vòng 58 BLOCKED-RAM
 * 0/46, menu sau S1 vòng 57 chưa xác nhận, chưa có kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 tại nền.
 * Mock withSessionRefresh cho 6 fixture cũ vòng 59, StaffByDuty và
 * SsoAdminGrids nameLabel fallback có dấu vòng 59, nút lọc đơn xin có
 * ngữ cảnh và lý do khóa nút In hồ sơ vòng 59, URI otpauth TOTP/HOTP
 * trần vòng 59 strip giữ issuer/label, nhãn ô kiểm viền hover/focus ở
 * prefers-contrast vòng 59, nghiên cứu vòng 59 hồ sơ truyền máu chuyên
 * sâu và nợ live vòng 59 chờ web-check vòng 68 ghi ở residual 32;
 * web-checker vòng 58 BLOCKED-RAM 0/46, web-checker vòng 59 chờ RAM bị
 * đóng trước khi trả nợ, menu sau S1 vòng 57 chưa xác nhận, chưa có tài liệu kết quả
 * web-check vòng 60 trong docs/ tại nền, không tự nhận đã đóng.
 * Sửa assertion cũ và test hành vi vai trò/menu session-refresh vòng 60,
 * ChamDiem/HangMuc ô bảng hết fmt() trần fallback có dấu trim đệm vòng 60,
 * DonXin Label-in-Name khi bận và lý do khóa phê duyệt, ToanVanHoSo focus
 * không rơi body khi tải lại vòng 60, khóa bí mật Stellar StrKey trần
 * vòng 60, tắt viền hover/focus nhãn ô kiểm khi in vòng 60, nghiên cứu
 * vòng 60 hồ sơ nội soi tiêu hóa và nợ live vòng 60 chờ web-check vòng 68
 * ghi ở residual 33; web-checker vòng 58 BLOCKED-RAM 0/46, web-checker
 * vòng 59 chờ RAM bị đóng trước khi trả nợ, chưa có tài liệu kết quả
 * web-check vòng 60 trong docs/ tại nền, menu sau S1 vòng 57 chưa xác
 * nhận, không tự nhận đã đóng.
 * Menu lùi organizeId khi thiếu topOrganizeId vòng 61, DonXin/PatientSearch
 * cellValueNode qua nameLabel vòng 61, BllxTree một cây render vùng sống
 * luôn mounted vòng 61, secret tách field/mảng mảnh vòng 61, textarea chỉ
 * kéo dọc vòng 61, nghiên cứu vòng 61 hồ sơ lọc máu thận nhân tạo đào sâu,
 * build nền vòng 60 FAIL cú pháp DonXinClient đã sửa ở S7 vòng 61 nhưng
 * rebuild xác nhận thuộc web-checker vòng 68 chưa có bằng chứng tại nền,
 * live vòng 61 PARTIAL 46/46 sau sửa cục bộ không tự nhận đã đóng, nợ live
 * vòng 61 chờ web-check vòng 68 ghi ở residual 34.
 * Live vòng 63 PARTIAL do build fail type hexSeedMaterial, parent đã sửa
 * ở 51a830738, rebuild xác nhận sửa type hexSeedMaterial chưa chạy live,
 * thuộc web-check vòng 68 (residual 37); console mờ Hồ sơ QC chưa rõ
 * nguồn, chưa xác minh live (residual 36).
 * Nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa trả, chờ web-check vòng 68,
 * tài liệu tại nền chưa có bằng chứng kết quả web-check vòng 64, vòng 65,
 * vòng 66 hay vòng 67 (residual 38, residual 39, residual 40 và residual 41);
 * web-check vòng 68 đang chạy song song, tài liệu tại nền không tự nhận đóng;
 * enrich BuildLoginStatusOpr lệch cơ sở anh em khi phiên có organizeId cụ
 * thể thì fail-closed vòng 67, ChamDiem/HangMuc/TinNhan hết gạch trần
 * placeholder chặn fallback vòng 67, cứu focus khi tải lại
 * ManageBrowse/DonXin và status đang tải DonXin vòng 67, mnemonic Algorand
 * Algo25 trần fail-closed vòng 67, hàng bảng bấm được không chờ double-tap
 * phóng to vòng 67, nghiên cứu vòng 67 hồ sơ chăm sóc giảm nhẹ và cuối đời.
 * getMenuListbyAppId fail-closed tổ chức/danh tính vòng 65, mnemonic
 * Polyseed trần vòng 65, nghiên cứu vòng 65 hồ sơ tim mạch can thiệp và
 * đặt stent mạch vành; enrich BuildLoginStatusOpr đối chiếu tổ chức phiên
 * fail-closed vòng 66, Shell và ToanVanHoSo hết gạch trần chân fallback
 * qua nameLabel vòng 66, PatientSearch placeholder/status đang tải/cứu
 * focus vòng 66, mnemonic Monero legacy trần vòng 66, chặn cuộn chuỗi
 * đúng trục bảy khung cuộn vòng 66, nghiên cứu vòng 66 hồ sơ kiểm soát
 * nhiễm khuẩn và giám sát nhiễm khuẩn bệnh viện.
 * Số đếm thật tại nền: 26 trang, 39 route API, 623 unit, 135 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc68 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-68.md'), 'utf8');
const doc68prev = readFileSync(join(appRoot, 'docs/kiem-ke-vong-67.md'), 'utf8');

function matrixRows(doc: string): Map<string, string> {
  const rows = new Map<string, string>();
  for (const line of doc.split('\n')) {
    if (!/^\| \d+ \|/.test(line)) continue;
    const cells = line.split('|').map((c) => c.trim());
    const action = cells[2].replace(/`/g, '');
    expect(rows.has(action), `trùng mục ${action}`).toBe(false);
    rows.set(action, cells[4]);
  }
  return rows;
}

function countFiles(dir: string, name: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name), name);
    else if (entry.name === name) total += 1;
  }
  return total;
}

describe('tài liệu web-mrqc vòng 68 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc68);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc68).toContain('mẫu số hiệu dụng 47');
    expect(doc68).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc68).toContain('47/47');
  });

  it('từng mục khớp vòng 67, không mục nào chuyển trạng thái', () => {
    const rows68 = matrixRows(doc68);
    const rows68prev = matrixRows(doc68prev);
    expect(rows68.size).toBe(rows68prev.size);
    const changed: string[] = [];
    for (const [action, status] of rows68) {
      if (status !== rows68prev.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc68).toContain('không mục nào chuyển trạng thái');
    expect(doc68).toContain('khớp từng mục với `docs/kiem-ke-vong-67.md`');
    expect(matrixRows(doc68).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc68);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    expect(rows.get('SysUser/Selector')).toBe('PASS');
    expect(rows.get('SysUser/UpdateUserRole')).toBe('PASS');
    expect(rows.get('Home/SwithOrg')).toBe('PASS');
    for (const key of [
      'DCWriter BLOCKED',
      'Screen-reader BLOCKED',
      'không có NVDA/VoiceOver/Orca',
      'không ghi PASS',
      'Loại trừ không phải PASS',
      'không hồi sinh ActiveX/Internet Explorer',
      'cổng EMR',
      'Nhãn menu DB không dấu',
      'nhãn menu DB không dấu',
      'Nợ live vòng 48, chờ web-check vòng 68',
      'Nợ live vòng 49, chờ web-check vòng 68',
      'trần 10.000 token bảng liên kết SSO',
      'phiên bị loại thay vì mất liên kết',
      'fallback ô bảng rỗng có dấu',
      'enterKeyHint ô lưu, co ngang mobile',
      'UserDetail khối lỗi tự',
      'ManageBrowse Label-in-Name',
      'TinNhan focus ô nhập trực',
      'số thẻ thanh toán (PAN) trần',
      'ô kiểm khóa còn dấu hiệu ở prefers-contrast',
      'nghiên cứu vòng 48',
      'hồ sơ tim mạch can thiệp',
      'mốc thời gian tái tưới máu',
      'tổn thương và stent truy',
      'thuốc cản quang và liều bức xạ',
      'kháng kết tập tiểu cầu kép',
      'đăng xuất hủy mọi phiên cùng người trong cổng này',
      'không chỉ phiên gắn token bị thu hồi',
      'enterKeyHint đăng nhập',
      'tên cơ sở rỗng một dòng',
      'co ngang Shell/DRG',
      'LoginForm khối lỗi tự vẽ luôn mounted',
      'LogoutButton',
      'Shell ghi chú menu cố định vùng status luôn mounted',
      'chặn IBAN trần',
      'viền hover forced-colors thấy được',
      'nghiên cứu vòng 49',
      'hồ sơ ngoại trú và phòng khám',
      'lượt khám khép kín trong ngày',
      'vấn đề đang theo dõi qua nhiều lượt',
      'kết quả chờ và chuyển tuyến không mất dấu',
      'hẹn tái khám có người chịu trách nhiệm',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Nợ live vòng 51, chờ web-check vòng 68',
      'token MRQC.API hết hạn phía máy chủ thì hủy cache',
      'xin lại và thử lại đúng 1 lần',
      'ManageBrowse ô ngày bỏ enterKeyHint',
      'tiêu đề chi tiết rỗng fallback',
      'DrgGroupForm nhãn/ô số rỗng',
      'ô số hồ sơ tắt tự sửa',
      'Label-in-Name khi bận và focus không rơi body',
      'verifier mật khẩu SCRAM/SQL Server/ASP.NET',
      'storedKey/serverKey',
      'thẻ tìm kiếm BllxTree không in thành khung rỗng',
      'nghiên cứu vòng 51',
      'hồ sơ phục hồi chức năng',
      'mục tiêu chức năng đo được',
      'thang điểm chuẩn đo lặp lại',
      'kế hoạch theo giai đoạn',
      'dụng cụ hỗ trợ truy xuất được',
      'cục xuất viện so với mục tiêu',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'Nợ live vòng 52, chờ web-check vòng 68',
      'khóa client Redis SSO theo cấu hình hiện tại',
      'thiếu cấu hình Redis thì fail-closed',
      'tắt tự viết hoa/sửa chính tả cho 5 ô mã định danh',
      'ChamDiem/HangMuc/StaffByDuty/SysConfig',
      'badge chưa đọc vùng sống',
      'luôn mounted, Shell bỏ khai popup menu sai mẫu',
      'BlockedPanel tiêu đề trống fallback',
      'S4 vòng 52 chặn mã QR Wi-Fi trần và S4 vòng 53 chặn tên khóa tài nguyên',
      'nút nhóm menu hiện tại gạch chân',
      'Highlight ở forced-colors; S6 kiểm kê vòng 52',
      'nghiên cứu vòng 52',
      'hồ sơ chẩn đoán hình ảnh',
      'chỉ định đúng câu hỏi lâm sàng',
      'ảnh và kết quả khớp một nghiên cứu',
      'kết quả nguy kịch khép\n    kín, rà soát đồng cấp và liều bức xạ truy vết được',
      'Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53, chờ web-check',
      'S5 vòng 53 sửa selector CSS aria-haspopup (residual 25)',
      'Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53, chờ web-check',
      'selector không khớp phần tử nào tại nền',
      'đã có hiệu\n    lực live',
      'không khôi phục `aria-haspopup`\n    sai mẫu chỉ để selector khớp',
      'sàng lọc an toàn thai kỳ và',
      'bộ ảnh và kết quả khớp một nghiên cứu trong PACS',
      'không ghi đè bản gốc, rà soát đồng cấp học từ sai lệch',
      'tỷ lệ chụp lại truy vết được theo nghiên cứu vòng 52',
      'Nợ live vòng 53, chờ web-check vòng 68',
      'wrapper token JWT user/dịch vụ BaseAPI tự hủy cache',
      'S1 vòng 54 đã nối caller baseapi/sso-admin/users qua wrapper',
      'đã nối caller ở S1 vòng 54',
      'Wrapper token vòng 53 đã nối caller ở S1 vòng 54',
      'invalidateUserToken',
      'callWithUserToken',
      'callWithServiceToken',
      'chưa tự nhận token JWT',
      'aria-label fallback tiếng Việt có dấu thay gạch trần',
      'nút Thử lại Label-in-Name khi bận',
      'vùng sống PatientSearch luôn mounted',
      'ô Giá trị SysConfig chống tự sửa',
      'tên khóa tài nguyên Azure AccountKey/primaryKey trần',
      'neo selector forced-colors nhóm menu theo',
      'aria-expanded',
      'nghiên cứu vòng 53',
      'hồ sơ hiến, lấy và ghép mô, bộ phận cơ thể người',
      'đồng thuận tự nguyện không thương mại',
      'xác định chết não tách khỏi ê-kíp ghép',
      'điều phối và phân bổ truy vết được',
      'theo dõi người hiến sống và người được ghép suốt',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
      'Nợ live vòng 54, chờ web-check vòng 68',
      'nối wrapper token vòng 53 vào caller',
      'PatientSearch',
      'aria-label/tiêu đề fallback tiếng Việt có dấu thay gạch trần',
      'giữ focus khi thu lại danh sách người dùng',
      'chặn token Fernet trần theo cấu trúc thân',
      'con trỏ progress cho trạng thái',
      'nghiên cứu vòng 54',
      'hồ sơ gây mê hồi sức chu phẫu',
      'tiền mê và đồng thuận, checklist an toàn phẫu thuật ba thời điểm',
      'checklist an toàn phẫu thuật ba thời điểm',
      'ghi chép gây mê theo dòng thời gian',
      'hồi tỉnh và PACU theo tiêu chí',
      'bàn giao có cấu trúc theo nghiên cứu vòng 54',
      'wrapper token đã nối caller tự hủy cache xin lại đúng 1 lần',
      'mrqc-r54-s1-token-wrapper-callers',
      'Nợ live vòng 55, chờ web-check vòng 68',
      'khóa client BaseAPI theo `BASE_API_URL` hiện tại',
      'đổi host tạo client mới, thiếu cấu hình fail-closed',
      'không gọi host cũ',
      'PatientSearch dòng chi tiết hồ sơ Khoa/Giường/Bác sĩ/',
      'Trạng thái bệnh án fallback tiếng Việt có dấu thay gạch trần',
      'Label-in-Name nút thử lại ManageBrowse',
      'vùng status StaffByDuty/SysConfig',
      'thông báo đang tải',
      'chặn token PASETO trần v1-v4 local/public',
      'phản hồi `:active` khi chạm trên máy không hover',
      'nghiên cứu vòng 55',
      'hồ sơ nhi khoa',
      'cân nặng hiện tại làm nền liều thuốc theo cân',
      'tăng trưởng và phát triển theo tuổi',
      'tiêm chủng khép kín',
      'cảnh báo sớm theo nhóm tuổi',
      'bảo vệ trẻ em và chuyển tiếp sang chăm sóc người lớn',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'Nợ live vòng 56, chờ web-check vòng 68',
      'guard operator/tổ chức phiên và tổ chức đích trước',
      'ghi vai trò người dùng',
      'BllxTree aria-label nameLabel fallback',
      'OrgSwitchList thông báo tiến trình chuyển cơ sở',
      'giữ trạng thái bận khi thành công',
      'tên gạch trần có nhãn thay thế',
      'chặn khóa Fernet trần 32 byte urlsafe-base64',
      'nút aria-disabled kèm aria-busy giữ con trỏ',
      'not-allowed thay progress',
      'nghiên cứu vòng 56',
      'hồ sơ bệnh truyền nhiễm và báo cáo dịch tễ',
      'chuỗi nguyên nhân tử vong và\n    mã ICD-10',
      'kiểm thảo đa chuyên khoa có ý kiến không thống nhất',
      'báo cáo cơ quan y tế dự phòng đúng hạn',
      'giao gia đình, báo cáo cơ quan quản lý và bảo mật',
      'chưa có tài liệu kết quả web-check vòng 56',
      'nhận nợ live vòng 56 đã',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 68/100', () => {
    const numbers = doc68
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc68).toContain('vòng review 68/100');
    expect(doc68).toContain('**48** là số **mục**');
    expect(doc68).toContain('ma trận mục không phải vòng review');
    expect(doc68).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc68).toContain('c98efe757');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 623 |', '| 135 |']) {
      expect(doc68, stated).toContain(stated);
    }
    expect(doc68).toContain('find src/app -name page.tsx');
    expect(doc68).toContain('find src/app/api -name route.ts');
    expect(doc68).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc68).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(624); // 623 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(136);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 68', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc68, step).toContain(step);
    }
    expect(doc68).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'Giới hạn bằng chứng mục 5 toàn văn hồ sơ',
      'EMR.API 5335',
      'zero-ZZFAKE',
      'ZZFAKE phải về zero trước production',
      'ZZFAKE137',
      'tuyệt đối không seed ZZFAKE lên production',
      'Selector (mục 32/34) hồi quy live',
      '`/nguoi-dung/chon`',
      '`/nguoi-dung limit=100`',
      '`/nhat-ky`',
      'BFF 502',
      'trên tài khoản ZZFAKE',
      'Sổ thiếu sót',
      '≥32 ký tự',
      'giám định BHYT',
      'Shell mẫu 3',
      'sạch HTML toàn văn',
      'CSP hai nhịp',
      'nghiên cứu vòng 29',
      'nghiên cứu vòng 30',
      'nghiên cứu vòng 31',
      'nghiên cứu vòng 32',
      'nghiên cứu vòng 33',
      'nghiên cứu vòng 34',
      'quản trị viết tắt',
      'danh mục viết tắt cấm tuyệt đối',
      'một viết tắt một nghĩa',
      'mở rộng đầy đủ lần đầu',
      'phím tắt mở',
      'bảo toàn tính toàn vẹn hồ sơ dài hạn',
      'chuỗi băm',
      'dấu thời gian tin cậy gia hạn được',
      'kho WORM',
      'di trú định dạng',
      'phân đoạn nội dung nhạy cảm',
      'nhãn bảo',
      'tiết lộ chọn lọc',
      'sao chép-chuyển tiếp',
      'ghi chép nhân bản',
      'trách nhiệm người ký',
      'đóng vòng phản hồi lỗi chất lượng hồ sơ tới khoa/phòng',
      'xác minh sửa độc lập',
      'leo thang quá hạn',
      'chỉ số tái phạm',
      'web-checker vòng 30 bị kẹt RAM',
      'vòng 30 chưa web-check',
      'reboot cắt 21/46 lượt',
      'được bù vòng 32',
      'tài liệu kết quả bù live vòng 32',
      'kết quả bù live vòng 32, vòng 33,',
      'vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong',
      'chưa có kết quả bù ghi tại nền',
      'route sso-adopt/cookie BFF chết/deep link',
      'cookie BFF chết còn SSO sống thì nhận lại phiên',
      'Route sso-adopt, cookie BFF chết và deep link, còn nợ hồi quy live',
      'GET /api/auth/sso-adopt',
      'đổi người ở SSO thì hủy phiên cũ',
      'Nhãn menu DB gốc không dấu',
      'không tự nhận khoản bù đó đã xong',
      'không tự nâng trạng thái',
      'quản trị phiên bản hạng mục',
      'không sửa hồi tố điểm đã chấm',
      'sẵn sàng giám định chủ',
      'chưa đủ cổng xóa Web MVC',
      'không tự nhận bằng chứng live',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'Nợ live vòng 52, chờ web-check vòng 68',
      'khóa client Redis SSO theo cấu hình hiện tại',
      'thiếu cấu hình Redis thì fail-closed',
      'tắt tự viết hoa/sửa chính tả cho 5 ô mã định danh',
      'ChamDiem/HangMuc/StaffByDuty/SysConfig',
      'badge chưa đọc vùng sống',
      'luôn mounted, Shell bỏ khai popup menu sai mẫu',
      'BlockedPanel tiêu đề trống fallback',
      'S4 vòng 52 chặn mã QR Wi-Fi trần và S4 vòng 53 chặn tên khóa tài nguyên',
      'nút nhóm menu hiện tại gạch chân',
      'Highlight ở forced-colors; S6 kiểm kê vòng 52',
      'nghiên cứu vòng 52',
      'hồ sơ chẩn đoán hình ảnh',
      'chỉ định đúng câu hỏi lâm sàng',
      'ảnh và kết quả khớp một nghiên cứu',
      'kết quả nguy kịch khép\n    kín, rà soát đồng cấp và liều bức xạ truy vết được',
      'Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53, chờ web-check',
      'S5 vòng 53 sửa selector CSS aria-haspopup (residual 25)',
      'Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53, chờ web-check',
      'selector không khớp phần tử nào tại nền',
      'đã có hiệu\n    lực live',
      'không khôi phục `aria-haspopup`\n    sai mẫu chỉ để selector khớp',
      'sàng lọc an toàn thai kỳ và',
      'bộ ảnh và kết quả khớp một nghiên cứu trong PACS',
      'không ghi đè bản gốc, rà soát đồng cấp học từ sai lệch',
      'tỷ lệ chụp lại truy vết được theo nghiên cứu vòng 52',
      'nghiên cứu vòng 36',
      'nghiên cứu vòng 37',
      'ghi nhận dị ứng và phản ứng có hại',
      'phân biệt dị ứng thật với không dung nạp',
      'gỡ nhãn sai theo quy trình an toàn có phê',
      'cảnh báo kê đơn không gây',
      'đối soát thuốc tại các điểm',
      'tiền sử dùng thuốc tốt nhất có thể',
      'quyết định cho từng thuốc',
      'phân loại chênh lệch có chủ đích và không chủ đích',
      'danh sách thuốc ra viện',
      'điều hướng client RSC khi cookie BFF chết',
      'lượng tài liệu quét và đính kèm',
      'trạng thái chờ gán chỉ mục với bốn',
      'đối chiếu hai định danh trước khi gán',
      'OCR chỉ là lớp',
      'tìm kiếm không phải lớp sự thật',
      'tài liệu gán nhầm cách ly và gán lại',
      'không xóa lặng lẽ',
      'giữ deep link an toàn sau',
      'đích nội bộ hợp lệ mới được giữ',
      'đích ngoài/mở chuyển hướng phải bị chặn',
      'kiểm toán truy cập hồ sơ',
      'nghiên cứu vòng 38',
      'tài liệu phẫu',
      'bảng kiểm an toàn ba giai đoạn trước gây',
      'đo riêng tuân thủ từng giai',
      'biên bản phẫu thuật đầy đủ và kịp thời',
      'kiểm đếm gạc kim dụng cụ đối soát',
      'nhãn bệnh phẩm đọc to kèm tên người bệnh',
      'truy xuất vật liệu cấy ghép',
      'vật cố ý để lại có kế hoạch lấy ra',
      'thủ thuật xâm lấn ngoài phòng mổ',
      'Chưa kiểm tra live trong lát S6 này',
      'Fixture Slack vòng 39 đã đổi để qua push protection',
      'fixture URL webhook Slack',
      'giá trị giả lập ghép từ biến',
      'không phải bí mật thật bị lộ',
      'dán URL webhook nguyên văn vào mã kiểm thử',
      'nghiên cứu vòng 39',
      'hồ sơ truyền máu',
      'truy xuất chế phẩm',
      'máu hai chiều từ người hiến tới người nhận',
      'chỉ định và đồng thuận truyền máu',
      'mẫu xét nghiệm hòa hợp đúng',
      'kiểm tra tại giường hai người',
      'phản ứng truyền máu',
      'số phận cuối của từng đơn vị máu đã cấp phát',
      'đăng xuất xóa cả cookie SSO',
      'không tự adopt lại trên máy dùng chung',
      'nghiên cứu vòng 40',
      'hồ sơ gây mê hồi sức ba giai',
      'khám trước gây mê kèm phân loại ASA và đánh giá đường thở',
      'bản ghi',
      'theo thời gian trong mổ với mốc khởi mê/thoát mê',
      'dữ liệu máy tự động đối chiếu ghi thủ công',
      'sự kiện bất thường suy ra từ dấu hiệu sinh tồn không bị ghi',
      'tiêu chí ra phòng hồi tỉnh',
      'đánh giá sau gây mê theo nghiên cứu vòng 40',
      'nghiên cứu vòng 41',
      'hồ sơ sản khoa và liên kết mẹ–sơ sinh',
      'theo dõi tim thai, định danh',
      'định danh sơ sinh và giấy chứng sinh',
      'đăng xuất hủy token SSO phía máy chủ',
      'token SSO đã hủy',
      'Windows/AD định dạng cố định trần',
      'fixture placeholder Slack vòng 39 bằng chuỗi ghép',
      'chặn hash mật',
      'khẩu định dạng cố định trần',
      'nghiên cứu vòng 42',
      'hồ sơ cấp cứu',
      'phân loại',
      'ưu tiên và tái phân loại khi chờ',
      'chuỗi mốc thời gian vàng',
      'bàn giao cấp cứu trước viện',
      'bỏ về chưa',
      'rời khoa trái khuyến cáo y tế',
      'lưu trú chờ giường nội trú',
      'quay lại cấp cứu trong bảy mươi hai giờ',
      'cache JWT',
      'khóa theo host AuthCenter',
      'gỡ cấu hình fail-closed',
      'khóa riêng ví tiền',
      'mã hóa định dạng cố định trần',
      'nghiên cứu vòng 43',
      'hồ sơ điều dưỡng và kế hoạch',
      'nhận định ban đầu theo nhu cầu cơ bản và phân cấp chăm sóc',
      'chẩn đoán điều dưỡng phân biệt với chẩn đoán y khoa',
      'mục tiêu chăm sóc',
      'đo được có thời hạn',
      'can thiệp gắn mục tiêu và đối soát bằng chứng',
      'đánh giá lại theo ca và khi tình trạng thay đổi',
      'bàn giao ca có cấu trúc kèm việc tồn',
      'khóa cache token Manage/MRQC theo host và tài khoản',
      'cache token không lẫn giữa các host/tài khoản',
      'container khóa riêng',
      'không có lớp giáp PEM định dạng cố định trần',
      'Nợ live vòng 44 do build fail, đã sửa ở S7, chờ web-check vòng 68',
      'Nợ live vòng 45, chờ web-check vòng 68',
      'Nợ live vòng 46, chờ web-check vòng 68',
      'chưa có tài liệu kết quả web-check vòng 45,',
      'không tự nhận nợ',
      'thu hồi token SSO hủy phiên BFF anh em cùng token trong cổng',
      'blob Salted__/os_crypt trần',
      'nghiên cứu vòng 45',
      'liên thông dữ',
      'liệu chuyển tuyến',
      'gói dữ liệu máy đọc được đủ trường bắt buộc',
      'ánh xạ thuật ngữ chẩn đoán/thuốc/xét nghiệm/',
      'vòng đời xác nhận tiếp nhận đã gửi/đã nhận/đã',
      'lan truyền sửa đổi và hủy bỏ sau khi',
      'ChamDiem phím',
      'fallback tên loại/mẫu tiếng Việt',
      'HangMuc khung nút co chống',
      'NoticeTabs/TinNhanClient vùng sống phân',
      'Label-in-Name nút gửi/placeholder, focus',
      'nút khóa',
      'còn dấu hiệu ở prefers-contrast',
      'TS17001',
      'enterKeyHint',
      'trùng thuộc tính JSX',
      'e27f2a1fe',
      'nghiên cứu vòng 44',
      'hồ sơ hồi sức tích cực',
      'cơ quan theo ngày',
      'dữ liệu máy và thuốc truyền liên tục',
      'vòng đời thiết bị xâm lấn',
      'ngày thiết bị làm mẫu',
      'gói chăm sóc hằng ngày ABCDEF',
      'sàng lọc mê sảng',
      'rời khoa hồi sức',
      'keystore/vault blob trần',
      'PKCS#12/JKS/JCEKS/KeePass/keytab/DPAPI/',
      'đăng nhập thành công hủy phiên BFF cũ trình kèm',
      'gắn liên kết token SSO cho phiên adopt khi cookie đã ký',
      'khóa riêng bech32 trần',
      'nsec/ncryptsec/AGE-SECRET-KEY-PQ/Cardano *_sk/*_xsk',
      'nghiên cứu vòng 46',
      'hồ sơ lọc máu thận nhân tạo chu kỳ',
      'đường vào mạch máu theo buổi',
      'liều lọc Kt/V và siêu lọc',
      'cách ly viêm gan theo máy/ca',
      'ChamDiem/HangMuc/SysConfig vùng sống lỗi tải luôn mounted',
      'nút thử lại chỉ hiện khi có lỗi',
      'nút chính giữ cặp Highlight khi hover ở forced-colors',
      'chọn cơ sở lỗi tải danh sách không nuốt',
      'nút tải lại 44px',
      'mã ngôn ngữ EN viết hoa',
      'chưa có tài liệu kết quả web-check vòng 46, vòng 47, vòng 48, vòng 49, vòng 50, vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67',
      'không trùng số vòng',
      'Nợ live vòng 47, chờ web-check vòng 68',
      'trần 32 phiên liên kết mỗi token SSO',
      'vượt trần hủy phiên liên kết cũ nhất',
      'fallback tên/mã rỗng có dấu',
      'đích chạm 44px',
      'PatientSearch/SsoAdminGrids/ToanVanHoSo/BllxTree vùng sống status luôn',
      'khóa khôi phục BitLocker/1Password trần',
      'nút chính bị khóa về ButtonFace/GrayText ở forced-colors',
      'nghiên cứu vòng 47',
      'hồ sơ điều trị ung thư và hóa trị toàn thân',
      'phác đồ theo chu kỳ',
      'liều tính lại theo diện tích cơ thể',
      'kiểm tra hai người trước pha chế và',
      'độc tính phân độ khép kín tới quyết định chu kỳ sau',
      'Phiên BFF liên cổng chưa hủy chéo',
      'phiên BFF ở cổng khác dùng cùng token SSO chưa bị hủy',
      'tồn đọng thiết kế liên cổng',
      'chưa có tài liệu kết quả web-check',
      'vòng 51, vòng 52, vòng 53, vòng 54, vòng 55, vòng 56, vòng 57, vòng 58, vòng 59, vòng 60, vòng 61, vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`',
      'Nợ live vòng 49, chờ web-check vòng 68',
      'đăng xuất hủy mọi phiên cùng người trong cổng này',
      'enterKeyHint đăng nhập',
      'tên cơ sở rỗng một dòng',
      'co ngang Shell/DRG',
      'LoginForm khối lỗi tự vẽ luôn mounted',
      'Shell ghi chú menu cố định vùng status luôn mounted',
      'chặn IBAN trần',
      'viền hover forced-colors thấy được',
      'nghiên cứu vòng 49',
      'hồ sơ ngoại trú và phòng khám',
      'lượt khám khép kín trong ngày',
      'vấn đề đang theo dõi qua nhiều lượt',
      'kết quả chờ và chuyển tuyến không mất dấu',
      'hẹn tái khám có người chịu trách nhiệm',
      'Nợ live vòng 50, chờ web-check vòng 68',
      'đăng xuất quét phiên cùng người cả khi token SSO đã mất khỏi Redis',
      'danh tính đã chứng minh lúc validate',
      'chữ cho trình đọc ở bảng hồ sơ/nhân viên/người dùng/thuốc',
      'chữ cho trình đọc ở bảng hồ sơ/nhân viên/người dùng/thuốc',
      'enterKeyHint tin nhắn',
      'khoản 44px',
      'HangMucTypes vùng sống luôn mounted',
      'focus thử lại',
      'chặn URI otpauth-migration cùng PresharedKey/psk trần',
      'thẻ lọc phía máy khách không in thành khung rỗng',
      'nghiên cứu vòng 50',
      'hồ sơ xạ trị ung thư',
      'vẽ thể tích đích có rà',
      'liều phân đoạn có kiểm tra độc lập',
      'từng phân liều đã chiếu đối soát với chỉ định',
      'tích lũy khi tái xạ trị',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Nợ live vòng 51, chờ web-check vòng 68',
      'token MRQC.API hết hạn phía máy chủ thì hủy cache',
      'xin lại và thử lại đúng 1 lần',
      'ManageBrowse ô ngày bỏ enterKeyHint',
      'tiêu đề chi tiết rỗng fallback',
      'DrgGroupForm nhãn/ô số rỗng',
      'ô số hồ sơ tắt tự sửa',
      'Label-in-Name khi bận và focus không rơi body',
      'verifier mật khẩu SCRAM/SQL Server/ASP.NET',
      'storedKey/serverKey',
      'thẻ tìm kiếm BllxTree không in thành khung rỗng',
      'nghiên cứu vòng 51',
      'hồ sơ phục hồi chức năng',
      'mục tiêu chức năng đo được',
      'thang điểm chuẩn đo lặp lại',
      'kế hoạch theo giai đoạn',
      'dụng cụ hỗ trợ truy xuất được',
      'cục xuất viện so với mục tiêu',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'Nợ live vòng 52, chờ web-check vòng 68',
      'khóa client Redis SSO theo cấu hình hiện tại',
      'thiếu cấu hình Redis thì fail-closed',
      'tắt tự viết hoa/sửa chính tả cho 5 ô mã định danh',
      'ChamDiem/HangMuc/StaffByDuty/SysConfig',
      'badge chưa đọc vùng sống',
      'luôn mounted, Shell bỏ khai popup menu sai mẫu',
      'BlockedPanel tiêu đề trống fallback',
      'S4 vòng 52 chặn mã QR Wi-Fi trần và S4 vòng 53 chặn tên khóa tài nguyên',
      'nút nhóm menu hiện tại gạch chân',
      'Highlight ở forced-colors; S6 kiểm kê vòng 52',
      'nghiên cứu vòng 52',
      'hồ sơ chẩn đoán hình ảnh',
      'chỉ định đúng câu hỏi lâm sàng',
      'ảnh và kết quả khớp một nghiên cứu',
      'kết quả nguy kịch khép\n    kín, rà soát đồng cấp và liều bức xạ truy vết được',
      'Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53, chờ web-check',
      'S5 vòng 53 sửa selector CSS aria-haspopup (residual 25)',
      'Selector CSS aria-haspopup vòng 52 đã sửa ở S5 vòng 53, chờ web-check',
      'selector không khớp phần tử nào tại nền',
      'đã có hiệu\n    lực live',
      'không khôi phục `aria-haspopup`\n    sai mẫu chỉ để selector khớp',
      'sàng lọc an toàn thai kỳ và',
      'bộ ảnh và kết quả khớp một nghiên cứu trong PACS',
      'không ghi đè bản gốc, rà soát đồng cấp học từ sai lệch',
      'tỷ lệ chụp lại truy vết được theo nghiên cứu vòng 52',
      'Nợ live vòng 53, chờ web-check vòng 68',
      'wrapper token JWT user/dịch vụ BaseAPI tự hủy cache',
      'S1 vòng 54 đã nối caller baseapi/sso-admin/users qua wrapper',
      'đã nối caller ở S1 vòng 54',
      'Wrapper token vòng 53 đã nối caller ở S1 vòng 54',
      'invalidateUserToken',
      'callWithUserToken',
      'callWithServiceToken',
      'chưa tự nhận token JWT',
      'aria-label fallback tiếng Việt có dấu thay gạch trần',
      'nút Thử lại Label-in-Name khi bận',
      'vùng sống PatientSearch luôn mounted',
      'ô Giá trị SysConfig chống tự sửa',
      'tên khóa tài nguyên Azure AccountKey/primaryKey trần',
      'neo selector forced-colors nhóm menu theo',
      'aria-expanded',
      'nghiên cứu vòng 53',
      'hồ sơ hiến, lấy và ghép mô, bộ phận cơ thể người',
      'đồng thuận tự nguyện không thương mại',
      'xác định chết não tách khỏi ê-kíp ghép',
      'điều phối và phân bổ truy vết được',
      'theo dõi người hiến sống và người được ghép suốt',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
      'Nợ live vòng 55, chờ web-check vòng 68',
      'khóa client BaseAPI theo `BASE_API_URL` hiện tại',
      'thiếu cấu hình fail-closed thay vì gọi host cũ kèm',
      'JWT/CheckPwd',
      'PatientSearch dòng chi tiết hồ sơ',
      'Khoa/Giường/Bác sĩ/Trạng thái bệnh án fallback tiếng Việt có dấu thay',
      'Label-in-Name nút thử lại ManageBrowse, vùng status',
      'StaffByDuty/SysConfig thông báo đang tải',
      'chặn token PASETO trần v1-v4',
      'local/public trong secret-guard/strip',
      'phản hồi `:active` khi chạm',
      'trên máy không hover được (globals.css)',
      'vòng 55 về hồ sơ nhi khoa, cân nặng hiện tại',
      'cân nặng hiện tại làm nền liều thuốc theo cân',
      'tiêm chủng khép kín, cảnh báo',
      'bảo vệ trẻ em và chuyển tiếp sang chăm sóc người lớn',
      'chưa có tài liệu kết quả web-check vòng 55 trong `docs/`',
      'không tự nhận nợ live vòng 55 đã đóng',
      'Nợ live vòng 57, chờ web-check vòng 68',
      'đối chiếu danh tính enrich operator',
      'BuildLoginStatusOpr',
      'S1 enrich identity chờ xác nhận live vòng 68',
      'dot1402',
      'ModifyApplyApprove',
      'BllxTree hết nhãn trùng mã',
      'NoticeTabs giữ focus khi chuyển tab',
      'mnemonic BIP39 trần',
      'nhãn ô kiểm không cursor-pointer có viền :active khi chạm',
      'nghiên cứu vòng 57',
      'hồ sơ kiểm thảo tử vong',
      'chuỗi nguyên nhân tử vong và\n    mã ICD-10',
      'không tự nhận nợ live vòng 57 đã đóng',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
      'Web-checker vòng 68 phải hồi',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });


  it('nợ live vòng 58 BLOCKED-RAM 0/46, menu S1 vòng 57 chưa xác nhận, residual 31', () => {
    for (const key of [
      'Nợ live vòng 58, chờ web-check vòng 68',
      'Web-checker vòng 58 BLOCKED-RAM 0/46',
      'menu sau S1 vòng 57 chưa xác nhận live',
      'chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền',
      'web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ',
      'chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền',
      'fixture dot1402 theo withSessionRefresh',
      'chốt sub_code và hủy token mới hỏng',
      'TinNhanClient và BllxTree chi',
      'tiết hết fmt trần, fallback tiếng Việt có dấu',
      'UserSelectorClient thông báo xác nhận thành công và sao chép lặp',
      'chặn authority user:password@host thiếu scheme trần',
      'viền hover/focus Highlight ở forced-colors',
      'nghiên cứu vòng 58',
      'hồ sơ phục hồi chức năng theo khung ICF',
      'phân biệt năng lực với thực hiện',
      'mục tiêu SMART',
      'tái hòa nhập cộng đồng',
      'không tự nhận nợ live vòng 58 đã',
      'không tự nhận menu đã xác',
      'Web-checker vòng 68 phải hồi',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });

  it('nợ live vòng 59, checker vòng 59 đóng chờ RAM, chưa có kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 tại nền, residual 32', () => {
    for (const key of [
      'Nợ live vòng 59, chờ web-check vòng 68',
      'Web-checker vòng 58 BLOCKED-RAM 0/46',
      'web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ',
      'menu sau S1 vòng 57 chưa xác nhận',
      'chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền',
      'không tự nhận nợ live vòng 59 đã đóng',
      'không tự nhận menu đã xác nhận',
      'không tự nhận khoản nợ live đã đóng',
      'mock withSessionRefresh cho 6 fixture cũ',
      'StaffByDuty và SsoAdminGrids nameLabel fallback',
      'nút lọc đơn xin có ngữ cảnh và lý do',
      'khóa nút In hồ sơ',
      'chặn URI otpauth TOTP/HOTP trần',
      'strip giữ issuer/label',
      'viền hover/focus nhãn ô',
      'kiểm ở prefers-contrast',
      'nghiên cứu vòng 59',
      'hồ sơ truyền máu chuyên sâu',
      'chỉ định theo ngưỡng hemoglobin',
      'định nhóm và máu chéo',
      'đồng thuận và từ chối từng chế phẩm',
      'truy vết túi máu hai chiều người hiến và người',
      'hoàn trả và hủy chế phẩm, khép kín kết cục',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });

  it('nợ live vòng 60, chưa có kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 tại nền, residual 33', () => {
    for (const key of [
      'Nợ live vòng 60, chờ web-check vòng 68',
      'Web-checker vòng 58 BLOCKED-RAM 0/46',
      'web-checker vòng 59 chờ RAM bị đóng trước khi trả nợ',
      'chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/` tại nền',
      'menu sau S1 vòng 57 chưa xác nhận',
      'không tự nhận nợ live vòng 60 đã đóng',
      'không tự nhận menu đã xác nhận',
      'không tự nhận khoản nợ live đã đóng',
      'sửa assertion cũ quét guard prepare dùng chung',
      'test hành vi vai trò/menu session-refresh',
      'ChamDiem/HangMuc ô bảng hết fmt() trần',
      'ô bảng fallback có dấu và trim đệm',
      'DonXin thu lại Label-in-Name khi bận',
      'lý do khóa phê duyệt',
      'ToanVanHoSo focus không rơi body khi tải lại',
      'chặn khóa bí mật Stellar StrKey trần',
      'tắt viền hover/focus nhãn ô kiểm khi in',
      'nghiên cứu vòng 60',
      'hồ sơ nội soi tiêu hóa',
      'định và chuẩn bị, an thần, mức hoàn',
      'mức hoàn thành và ảnh mốc giải phẫu',
      'hiện và cắt tổn thương',
      'sinh thiết khép kín giải phẫu bệnh',
      'ống soi truy vết được',
      'biến chứng và khoảng theo dõi sau nội soi',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
      'Web-checker vòng 68 phải hồi quy live',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });


  it('nợ live vòng 61, build nền vòng 60 FAIL cú pháp DonXinClient sửa S7 vòng 61, live PARTIAL 46/46 sau sửa cục bộ, residual 34', () => {
    for (const key of [
      'Nợ live vòng 61, build nền vòng 60 FAIL cú pháp DonXinClient đã sửa ở',
      'S7 vòng 61, chờ rebuild xác nhận của web-checker vòng 68',
      'menu lùi organizeId khi thiếu',
      'topOrganizeId, cả hai thiếu/trắng thì 401 fail-closed',
      'DonXin/PatientSearch cellValueNode qua nameLabel',
      'BllxTree một cây render vùng sống luôn mounted',
      'không rơi focus body, đóng chi tiết nút mở đã tháo thì về ô tìm',
      'chặn secret tách field/mảng mảnh trong secret-guard/strip',
      'textarea chỉ kéo dọc, nút lịch/xóa gốc có con trỏ pointer',
      'nghiên cứu vòng 61',
      'hồ sơ lọc máu thận nhân tạo đào sâu',
      'mốc thời gian vàng, tiêu sợi huyết và lấy huyết khối',
      'kiểm soát nhiễm khuẩn HBV và HCV',
      'dự phòng thứ phát, bàn giao và kết cục chín mươi ngày',
      'chuyển comment JSX ra ngoài ngoặc ternary',
      'DonXinClient, thêm guard cú pháp',
      'chưa có bằng chứng rebuild xác nhận trên nền đã merge',
      'rebuild xác nhận thuộc web-checker vòng 68',
      'không tự nhận khoản nợ build này đã đóng',
      'Live vòng 61 ghi PARTIAL 46/46 sau sửa cục bộ',
      'không phải bằng chứng rebuild/web-check trên nền',
      'chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`',
      'không tự nhận nợ live vòng 61 đã đóng',
      'không tự nhận menu đã xác nhận',
      'không tự nhận khoản nợ live đã đóng',
      'Web-checker vòng 68 phải rebuild xác nhận build xanh trên nền đã merge',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });


  it('nợ live vòng 62, chưa có kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 tại nền, residual 35; console mờ Hồ sơ QC residual 36', () => {
    for (const key of [
      'Nợ live vòng 62, chờ web-check vòng 68',
      'qc routes và chọn cơ sở chuẩn hóa tổ chức phiên như',
      'bỏ fallback demo, cả hai thiếu thì 401 fail-closed',
      'ManageBrowse/SysConfig/DRG hết fmt trần, nameLabel trim và',
      'fallback tiếng Việt có dấu',
      'nút Thử lại ChamDiem/HangMuc/TinNhan',
      'Label-in-Name khi bận',
      'chặn seed/khóa riêng hex có ngữ cảnh khóa',
      'secret-guard/strip/schema',
      'chính nền xanh trực tiếp theo Highlight ở forced-colors',
      'nghiên cứu vòng 62',
      'hồ sơ đột quỵ cấp',
      'mốc thời gian vàng, tiêu sợi huyết và',
      'lấy huyết khối, đơn vị đột quỵ, dự phòng thứ phát',
      'sàng lọc nuốt',
      'trước ăn uống đường miệng, điểm NIHSS thành phần',
      'chín mươi ngày theo Rankin sửa đổi',
      'chưa có tài liệu kết quả web-check vòng 62, vòng 63, vòng 64, vòng 65, vòng 66 hay vòng 67 trong `docs/`',
      'nhận nợ live vòng 62 đã đóng',
      'không tự nhận menu đã xác nhận',
      'không tự nhận khoản nợ live đã đóng',
      'Web-checker vòng 68 phải hồi',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
      'Console mờ Hồ sơ QC, chưa rõ nguồn, chưa xác minh live',
      'console mờ Hồ sơ QC chưa rõ nguồn',
      'minh live (chi tiết residual 36)',
      'không tự nhận tồn đọng này đã đóng',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });

  it('live vòng 63 PARTIAL build fail hexSeedMaterial, parent sửa 51a830738, rebuild thuộc web-check vòng 68; console mờ chưa rõ nguồn', () => {
    for (const key of [
      'Live vòng 63 PARTIAL do build fail type `hexSeedMaterial`',
      'parent đã sửa ở `51a830738`',
      'chờ rebuild xác nhận ở web-check vòng 68',
      'Rebuild xác nhận build xanh',
      'không tự nhận nợ live vòng 63 đã đóng',
      'không tự nhận build đã xanh',
      'residual 37',
      'Console mờ Hồ sơ QC, chưa rõ nguồn, chưa xác minh live',
      'console mờ Hồ sơ QC chưa rõ nguồn',
      'chưa xác định được là chữ/',
      'không tự nhận tồn đọng này đã đóng',
      'chặn share mnemonic SLIP-0039 trần',
      'nghiên cứu vòng 63',
      'hồ sơ tâm thần',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc68).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc68).not.toMatch(/[一-鿿]/);
  });
  it('nợ live vòng 64 chưa trả, chờ web-check vòng 68, chưa có bằng chứng tại nền, residual 38', () => {
    for (const key of [
      'Nợ live vòng 64, chưa trả, chờ web-check vòng 68',
      'chưa có tài liệu kết quả web-check vòng 64',
      'tài liệu tại nền chưa có bằng chứng kết quả',
      'không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng',
      'envelope dịch vụ thiếu tổ chức',
      'fail-closed tại lib, trừ chọn cơ sở theo userId',
      'BlockedPanel/OrgSwitchList/HangMucTypes hết đệm và',
      'gạch trần, fallback tiếng Việt có dấu',
      'DrgGroupForm placeholder',
      'vào tên truy cập, giữ focus khi chạy lại hàng loạt',
      'chặn mnemonic',
      'Electrum trần trong secret-guard/strip',
      'tắt vệt chạm mặc định ngoài',
      'mẫu 3 trên điều khiển tương tác (globals.css)',
      'nghiên cứu vòng 64',
      'hồ sơ quản lý kháng sinh và',
      'dược lâm sàng',
      'nuôi cấy trước kháng sinh, xem xét lại bốn mươi tám tới bảy mươi hai',
      'giờ và giảm bậc, liều theo chức năng thận, dị ứng và tương tác, kháng',
      'sinh dự phòng phẫu thuật, theo dõi nồng độ thuốc và kháng thuốc theo',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });

  it('nợ live vòng 65 chưa trả, chờ web-check vòng 68, chưa có bằng chứng tại nền, residual 39', () => {
    for (const key of [
      'Nợ live vòng 65, chưa trả, chờ web-check vòng 68',
      'chưa có tài liệu kết quả web-check vòng 64, vòng 65, vòng 66 hay vòng 67',
      'tài liệu tại nền chưa có bằng chứng kết quả',
      'không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng',
      'getMenuListbyAppId',
      'fail-closed tổ chức/danh tính tại lib',
      'StaffByDuty/SsoAdminGrids hết gạch trần',
      'tên khoa placeholder không chặn',
      'ToanVanHoSo vùng sống luôn mounted',
      'nút Thử lại',
      'Label-in-Name khi bận',
      'chặn mnemonic Polyseed trần',
      'con trỏ pointer cho select và nút tăng/giảm ô số',
      'nghiên cứu vòng 65',
      'hồ sơ tim mạch can thiệp và đặt stent mạch vành',
      'chỉ định và tính phù hợp, đồng thuận',
      'chống đông và kháng kết tập tiểu cầu kép',
      'thuốc cản quang, thuốc ra viện, theo dõi và tái',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'residual 39',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
    ]) {
      expect(doc68, key).toContain(key);
    }
  });

  it('nợ live vòng 66 chưa trả, chờ web-check vòng 68, rebuild hexSeedMaterial chưa chạy live, console mờ Hồ sơ QC, residual 40', () => {
    for (const key of [
      'Nợ live vòng 66, chưa trả, chờ web-check vòng 68',
      'chưa có tài liệu kết quả web-check vòng 64, vòng 65, vòng 66 hay vòng 67',
      'nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa trả',
      'rebuild xác nhận sửa type `hexSeedMaterial` chưa chạy live',
      'console mờ Hồ sơ QC chưa rõ nguồn, chưa xác minh live',
      'không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng',
      'không tự nhận build đã xanh',
      'BuildLoginStatusOpr',
      'đối chiếu tổ chức phiên fail-closed',
      'tập mã tổ chức của operator enrich phải giao với tập mã tổ chức của phiên',
      'ToanVanHoSo hết gạch trần chân fallback',
      'PatientSearch placeholder vào tên truy cập',
      'status đang tải luôn mounted, cứu focus khi tải lại',
      'chặn mnemonic Monero legacy trần',
      'chặn cuộn chuỗi đúng trục',
      'nghiên cứu vòng 66',
      'kiểm soát nhiễm khuẩn và giám sát nhiễm',
      'định nghĩa ca bệnh có phiên bản',
      'mẫu số ngày thiết bị và ngày người bệnh đối soát được',
      'gói phòng ngừa toàn bộ hoặc không',
      'vệ sinh tay theo năm thời điểm',
      'cách ly và vi khuẩn đa kháng',
      'nhiễm khuẩn vết mổ theo dõi sau ra viện',
      'cụm ca và dịch',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'residual 40',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
    ]) {
      expect(doc68, key).toContain(key);
    }
    // guard vòng 67 vẫn khóa tài liệu vòng 67 tại nền: ma trận hai vòng khớp
    expect(matrixRows(doc68prev).size).toBe(48);
    expect(matrixRows(doc68prev).get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
  });


  it('nợ live vòng 67 chưa trả, chờ web-check vòng 68 đang chạy song song, chưa có bằng chứng tại nền, residual 41', () => {
    for (const key of [
      'Nợ live vòng 67, chưa trả, chờ web-check vòng 68',
      'chưa có tài liệu kết quả web-check vòng 64',
      'vòng 65, vòng 66 hay vòng 67 trong `docs/`',
      'nợ live vòng 64, vòng 65, vòng 66 và vòng 67 chưa trả',
      'web-check vòng 68 đang chạy song song',
      'tài liệu tại nền chưa có bằng chứng kết quả',
      'không tự nhận nợ live vòng 64, vòng 65, vòng 66 hay vòng 67 đã đóng',
      'BuildLoginStatusOpr',
      'lệch cơ sở anh em khi phiên có organizeId cụ thể thì fail-closed',
      'ChamDiem/HangMuc/TinNhan hết gạch trần placeholder chặn fallback',
      'cứu focus khi tải lại',
      'ManageBrowse/DonXin',
      'status đang tải DonXin',
      'chặn mnemonic',
      'Algorand Algo25 trần fail-closed trong secret-guard/strip',
      'hàng bảng bấm được',
      'không chờ double-tap phóng to',
      'nghiên cứu vòng 67',
      'hồ sơ chăm sóc giảm nhẹ và cuối đời',
      'nguyện vọng và người đại diện',
      'thuốc dự phòng',
      'kế hoạch những ngày cuối, bàn giao về nhà',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–67',
      'khớp từng mục với `docs/kiem-ke-vong-67.md`',
      'Đối chiếu vòng 67 sang vòng 68: không chuyển trạng thái',
      'vòng review 68/100',
      'c98efe757',
      'residual 41',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Screen-reader BLOCKED',
      'Nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
    ]) {
      expect(doc68, key).toContain(key);
    }
    // guard vòng 67 vẫn khóa tài liệu vòng 67 tại nền: ma trận hai vòng khớp
    expect(matrixRows(doc68prev).size).toBe(48);
    expect(matrixRows(doc68prev).get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
  });

});
