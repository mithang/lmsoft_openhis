import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 14 — S3 tiếp cận (a11y), chỉ src/components + test này
 * (nền V2.2 bfe630cc7). Khuyết thật còn sót, đúng residual vòng 13
 * ghi cho parent: chín nút AppButton còn `loading={...}` —
 * AppButton (packages/ui-web) tự gắn `disabled={disabled ||
 * loading}` nên ngay khi bấm gửi/tải, nút đang focus bị disabled
 * và focus rơi về body; lỗi trả về thì vị trí bàn phím đã mất,
 * phải Tab lại từ đầu trang. Gồm: Tải bảng chấm điểm + Lưu điểm
 * chấm (ChamDiemClient), Tải hạng mục + Lưu/Thêm hạng mục
 * (HangMucClient), Đăng nhập (LoginForm), nút tìm kiếm dùng
 * chung (ManageBrowse), Tìm hồ sơ (PatientSearch), Tìm nhân
 * viên (StaffByDuty), Gửi tin kiểm soát chất lượng
 * (TinNhanClient). Sửa một họ như vòng 10–13: aria-disabled +
 * aria-busy + lớp mờ/con trỏ cấm điều kiện + chữ "Đang xử lý…"
 * giữ nguyên nhãn gốc khi rảnh, chặn handler thay disabled —
 * nút đọc (tải/tìm) chặn bằng trạng thái loading trong onSubmit,
 * nút ghi (lưu/gửi/đăng nhập) chặn bằng ref đặt ngay trước khi
 * gọi máy chủ và gỡ trong finally, nên Enter trong ô nhập/bấm
 * đúp cùng nhịp cũng không gửi trùng (đăng nhập trùng còn rủi ro
 * khóa tài khoản), lỗi kiểm tra tại chỗ không khóa nút. Kèm teal
 * còn sót duy nhất trong components: thông báo đã lưu cấu hình
 * (SysConfigClient bg-teal-50/text-teal-900) về mẫu 3 trắng +
 * viền #003087 như thông báo thành công các màn anh em, bỏ lớp
 * chết disabled:opacity-50 trong btnCls cùng tệp (không nút nào
 * còn disabled thật ở đó). Giữ nguyên nghiệp vụ/payload/testid,
 * đích chạm 44px của AppButton, tiếng Việt có dấu.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/focus/chặn gửi trùng, không chứng minh trải nghiệm đọc
 * màn hình. AppButton gốc ở packages/ui-web vẫn tự disabled khi
 * loading — ngoài phạm vi slice, components không còn dùng
 * loading nữa nên không chạm đường đó.
 * Residual khi merge: mrqc-r4-s3-a11y dòng 156–157 khóa nguyên
 * văn btnCls `disabled:opacity-50` + `bg-teal-50 ... text-teal-900`
 * của SysConfigClient — parent cập nhật 2 assertion sang mẫu 3,
 * nghiệp vụ lưu cấu hình giữ nguyên.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const chamDiem = comp('ChamDiemClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const login = comp('LoginForm.tsx');
const manageBrowse = comp('ManageBrowse.tsx');
const patientSearch = comp('PatientSearch.tsx');
const staffByDuty = comp('StaffByDuty.tsx');
const tinNhan = comp('TinNhanClient.tsx');
const sysConfig = comp('SysConfigClient.tsx');

const busyBtn = (type: string, state: string) =>
  `<AppButton type="${type}" aria-disabled={${state} || undefined} aria-busy={${state} || undefined} className={${state} ? 'cursor-not-allowed opacity-50' : ''}`;

describe('MRQC r14 S3 a11y — nút tải/tìm giữ focus, không còn loading tự disabled', () => {
  it('không component nào còn AppButton loading={...} (đường tự disabled)', () => {
    for (const src of [chamDiem, hangMuc, login, manageBrowse, patientSearch, staffByDuty, tinNhan]) {
      expect(src).not.toMatch(/<AppButton[^>]*loading=\{/);
    }
  });

  it('ChamDiemClient: Tải bảng chấm điểm aria-disabled + chặn onSubmit khi đang tải', () => {
    expect(chamDiem).toContain(busyBtn('submit', 'loading'));
    expect(chamDiem).toContain("{loading ? 'Đang xử lý…' : 'Tải bảng chấm điểm'}");
    expect(chamDiem).toContain('e.preventDefault();\n          if (loading) return;');
  });

  it('HangMucClient: Tải hạng mục aria-disabled + chặn onSubmit khi đang tải', () => {
    expect(hangMuc).toContain(busyBtn('submit', 'loading'));
    expect(hangMuc).toContain("{loading ? 'Đang xử lý…' : 'Tải hạng mục'}");
    expect(hangMuc).toContain('e.preventDefault();\n          if (loading) return;');
  });

  it('ManageBrowse: nút tìm kiếm dùng chung aria-disabled + chặn onSubmit, nhãn searchLabel giữ nguyên', () => {
    expect(manageBrowse).toContain(busyBtn('submit', 'loading'));
    expect(manageBrowse).toContain("{loading ? 'Đang xử lý…' : searchLabel}");
    expect(manageBrowse).toContain('function onSubmit(e: React.FormEvent) {\n    e.preventDefault();');
    expect(manageBrowse).toContain('    if (loading) return;\n    void fetchRows(params);');
  });

  it('PatientSearch: Tìm hồ sơ aria-disabled + chặn onSubmit khi đang tải', () => {
    expect(patientSearch).toContain(busyBtn('submit', 'loading'));
    expect(patientSearch).toContain("{loading ? 'Đang xử lý…' : 'Tìm hồ sơ'}");
    expect(patientSearch).toContain('e.preventDefault();\n          if (loading) return;');
  });

  it('StaffByDuty: Tìm nhân viên aria-disabled + chặn onSubmit khi đang tải', () => {
    expect(staffByDuty).toContain(busyBtn('submit', 'loading'));
    expect(staffByDuty).toContain("{loading ? 'Đang xử lý…' : 'Tìm nhân viên'}");
    expect(staffByDuty).toContain('e.preventDefault();\n          if (loading) return;');
  });
});

describe('MRQC r14 S3 a11y — nút ghi giữ focus, ref chặn gửi trùng', () => {
  it('ChamDiemClient: Lưu điểm chấm aria-disabled, savingRef khóa trước gọi máy chủ, gỡ ở finally', () => {
    expect(chamDiem).toContain(`${busyBtn('button', 'saving')} onClick={() => void save()}>`);
    expect(chamDiem).toContain("{saving ? 'Đang xử lý…' : 'Lưu điểm chấm'}");
    expect(chamDiem).toContain('const savingRef = useRef(false);');
    expect(chamDiem).toContain('if (savingRef.current) return;');
    expect(chamDiem).toContain('savingRef.current = true;\n    setSaving(true);');
    expect(chamDiem).toContain('savingRef.current = false;\n      setSaving(false);');
  });

  it('HangMucClient: Lưu/Thêm hạng mục aria-disabled, savingRef chặn Enter/bấm đúp, nhãn theo form.Id giữ nguyên', () => {
    expect(hangMuc).toContain(busyBtn('submit', 'saving'));
    expect(hangMuc).toContain("{saving ? 'Đang xử lý…' : form.Id ? 'Lưu thay đổi' : 'Thêm hạng mục'}");
    expect(hangMuc).toContain('const savingRef = useRef(false);');
    expect(hangMuc).toContain('if (savingRef.current) return;');
    expect(hangMuc).toContain('savingRef.current = true;\n    setSaving(true);');
    expect(hangMuc).toContain('savingRef.current = false;\n      setSaving(false);');
  });

  it('TinNhanClient: Gửi tin aria-disabled, sendingRef chặn gửi trùng', () => {
    expect(tinNhan).toContain(busyBtn('submit', 'sending'));
    expect(tinNhan).toContain("{sending ? 'Đang xử lý…' : 'Gửi tin kiểm soát chất lượng'}");
    expect(tinNhan).toContain('const sendingRef = useRef(false);');
    expect(tinNhan).toContain('if (sendingRef.current) return;');
    expect(tinNhan).toContain('sendingRef.current = true;\n    setSending(true);');
    expect(tinNhan).toContain('sendingRef.current = false;\n      setSending(false);');
  });

  it('LoginForm: Đăng nhập aria-disabled, loadingRef chặn gửi trùng (tránh khóa tài khoản)', () => {
    expect(login).toContain(busyBtn('submit', 'loading'));
    expect(login).toContain("{loading ? 'Đang xử lý…' : 'Đăng nhập'}");
    expect(login).toContain('const loadingRef = useRef(false);');
    expect(login).toContain('if (loadingRef.current) return;');
    expect(login).toContain('loadingRef.current = true;\n    setLoading(true);');
    expect(login).toContain('loadingRef.current = false;\n      setLoading(false);');
    // Kiểm tra ô trống vẫn trước khóa ref: lỗi tại chỗ không khóa nút.
    expect(login.indexOf("setError('Vui lòng nhập mật khẩu')")).toBeLessThan(
      login.indexOf('loadingRef.current = true;'),
    );
  });
});

describe('MRQC r14 S3 a11y — hết teal trong components, mẫu 3 một xanh #003087', () => {
  it('SysConfigClient: thông báo đã lưu trắng + viền #003087 như màn anh em, không teal/lớp disabled chết', () => {
    expect(sysConfig).not.toMatch(/\bteal-/);
    expect(sysConfig).toContain(
      'className="mt-2 rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800" role="status"',
    );
    expect(sysConfig).not.toContain('disabled:opacity-50');
    // Nội dung thông báo + mã đã lưu giữ nguyên nghiệp vụ.
    expect(sysConfig).toContain('(mã đã lưu: ${savedCode})');
  });
});
