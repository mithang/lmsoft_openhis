import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 50 — S2 UI mẫu 3 (trắng, một xanh #003087, menu ngang,
 * không sidebar/gradient/màu mè), chỉ components + app, KHÔNG
 * Shell.tsx/LoginForm.tsx/lib/globals.css/docs (tránh trùng S3),
 * nền 67e9957af.
 * Lỗi UI thật còn sót:
 * - PatientSearch/StaffByDuty: hai bảng duy nhất chưa có
 *   cellValueNode — ô rỗng hiện "—" trần, trình đọc màn hình đọc
 *   dấu gạch/bỏ qua thay vì "Không có dữ liệu" như mọi bảng anh em
 *   (ManageBrowse vòng 4, TinNhanClient r37).
 * - UsersClient: cột Tên nhân viên/Khoa/Tổ chức lách dashAware đã
 *   có trong chính file (chỉ cột Tài khoản/Thao tác dùng) — rỗng
 *   vẫn gạch trần; liên kết tài khoản 1 ký tự rộng dưới 44px.
 * - app/page.tsx: cột Mã/Tên cách dùng thuốc rỗng thành "—" từ
 *   bước map nhưng render trần, lách dashAware của py/yplx/zt.
 * - DonXinClient: chi tiết hạng mục loại/tên/mã rỗng hiện
 *   "—: — (—)", giá trị đệm khoảng trắng hiện nguyên đệm.
 * - chon-co-so: tài khoản chưa xác định hiện "—" trần, trong khi
 *   tên cơ sở ngay trên đã có fallback tiếng Việt có dấu.
 * - TinNhanClient: ô nhập mã người nhận trực tiếp + các ô nhập
 *   trong lưới trường thiếu enterKeyHint (mọi ô nhập anh em đều
 *   có); ô mã bị bàn phím mobile tự viết hoa/sửa chính tả.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const patient = read('src/components/PatientSearch.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const home = read('src/app/page.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const chonCoSo = read('src/app/chon-co-so/page.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');

describe('MRQC r50 S2 — PatientSearch/StaffByDuty ô rỗng có chữ cho trình đọc', () => {
  it('PatientSearch có cellValueNode: gạch ẩn + sr-only Không có dữ liệu, giá trị thật bẻ chuỗi liền', () => {
    expect(patient).toContain('function cellValueNode(s: string)');
    expect(patient).toContain('<span aria-hidden="true">—</span>');
    expect(patient).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(patient).toContain('<span className="break-words [overflow-wrap:anywhere]">{s}</span>');
  });

  it('PatientSearch cả 5 cột dữ liệu qua cellValueNode, không ô fmt trần', () => {
    expect(patient).toContain('cellValueNode(fmt(r.Xm))');
    expect(patient).toContain('cellValueNode(fmt(r.Zyh))');
    expect(patient).toContain('cellValueNode(fmt(firstNonBlank(r.BedName, r.BedCode)))');
    expect(patient).toContain('cellValueNode(fmt(firstNonBlank(r.DeptName, r.DeptCode)))');
    expect(patient).toContain("cellValueNode(formatCellValue(r.Ryrq ?? '', 'Ryrq'))");
    expect(patient).not.toContain('>{fmt(r.Xm)}</span>');
  });

  it('StaffByDuty có cellValueNode và cả 3 cột qua nó', () => {
    expect(staff).toContain('function cellValueNode(s: string)');
    expect(staff).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(staff).toContain('cellValueNode(fmt(r.StaffName))');
    expect(staff).toContain('cellValueNode(fmt(r.StaffGh))');
    expect(staff).toContain('cellValueNode(fmt(firstNonBlank(r.ksmc, r.ks)))');
    expect(staff).not.toContain('>{fmt(r.StaffName)}</span>');
  });
});

describe('MRQC r50 S2 — UsersClient dashAware mọi cột + đích chạm tài khoản 44px', () => {
  it('cột Tên nhân viên/Khoa/Tổ chức qua dashAware như cột Tài khoản', () => {
    expect(users).toContain('{dashAware(text(r.name))}');
    expect(users).toContain('dashAware(r.departmentName?.trim()');
    expect(users).toContain("{dashAware(r.organizeName?.trim() ? r.organizeName.trim() : '—')}");
    expect(users).not.toContain('>{text(r.name)}</span>');
  });

  it('liên kết tài khoản ngắn (1 ký tự) vẫn rộng tối thiểu 44px, cao 44px sẵn có', () => {
    expect(users).toContain(
      'className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center font-mono',
    );
  });
});

describe('MRQC r50 S2 — fallback rỗng tiếng Việt có dấu còn sót', () => {
  it('trang chủ: cột Mã/Tên cách dùng thuốc qua dashAware như py/yplx/zt', () => {
    expect(home).toContain('{dashAware(r.yfCode)}');
    expect(home).toContain('{dashAware(r.yfmc)}');
    expect(home).not.toContain('>{r.yfCode}</span>');
    expect(home).not.toContain('>{r.yfmc}</span>');
  });

  it('DonXinClient chi tiết hạng mục: loại/tên/mã rỗng có nhãn tiếng Việt, giá trị cắt đệm', () => {
    expect(donXin).toContain("group.Type.trim() ? group.Type.trim() : '(không rõ loại hạng mục)'");
    expect(donXin).toContain("item.Name.trim() ? item.Name.trim() : '(không rõ tên mục)'");
    expect(donXin).toContain("item.Code.trim() ? item.Code.trim() : '(không rõ mã mục)'");
    expect(donXin).not.toContain("group.Type.trim() ? group.Type : '—'");
  });

  it('chọn cơ sở: tài khoản chưa xác định có fallback tiếng Việt như tên cơ sở', () => {
    expect(chonCoSo).toContain("{accountCode ?? '— (chưa xác định được tài khoản)'}");
    expect(chonCoSo).not.toContain("{accountCode ?? '—'}");
  });
});

describe('MRQC r50 S2 — TinNhanClient enterKeyHint + ô mã không bị tự sửa', () => {
  it('ô nhập mã người nhận trực tiếp enterKeyHint next, tắt viết hoa/sửa chính tả', () => {
    expect(tinNhan).toContain('name="zyysghDirect" autoComplete="off" enterKeyHint="next"');
    expect(tinNhan).toContain('autoCapitalize="none"');
    expect(tinNhan).toContain('autoCorrect="off"');
    expect(tinNhan).toContain('spellCheck={false}');
  });

  it('ô nhập trong lưới trường enterKeyHint next, ô ngày không gắn gợi ý phím', () => {
    expect(tinNhan).toContain("enterKeyHint={f.type === 'date' ? undefined : 'next'}");
  });

  it('mẫu 3 giữ nguyên: một xanh #003087, không gradient/sidebar trong file đã chạm', () => {
    for (const src of [patient, staff, users, home, donXin, chonCoSo, tinNhan]) {
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
    expect(tinNhan).toContain('focus-visible:outline-[#003087]');
  });
});
