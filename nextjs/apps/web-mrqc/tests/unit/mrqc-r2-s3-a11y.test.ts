import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 2 — S3 tiếp cận (a11y) trang/component còn lại, không Shell.tsx.
 * Khuyết thật còn lại sau vòng 1 S3 (đo trên nền 0d922ece4):
 * (1) Liên kết inline chỉ gạch chân (~20px, dưới 44px): /cai-dat →
 *     /nhat-ky, /nhat-ky → /cai-dat, /thong-bao → /thong-bao-chua-doc,
 *     /ho-so/xem-truoc → cây bệnh án, liên kết mô-đun trang chủ, liên
 *     kết tài khoản từng dòng + nút tải lại khoa ở /nguoi-dung, liên
 *     kết quay lại ở trạng thái lỗi chi tiết người dùng.
 * (2) Phân trang cách dùng thuốc trang chủ px-3 py-2 (~36px) và tên
 *     truy cập "Trước"/"Sau" mơ hồ ngoài ngữ cảnh.
 * (3) Nút theo dòng trùng tên truy cập: "Chọn hồ sơ"/"Đang chọn"
 *     (PatientSearch, trạng thái chọn chỉ qua chữ), "Xem chi tiết"
 *     (UsersClient), "Xem" (ManageBrowse dùng chung nhiều trang) —
 *     trình đọc màn hình không phân biệt được dòng nào, cũng không
 *     biết dòng đang chọn/đang xem chi tiết.
 * (4) Nút sắp xếp tài khoản chỉ hiện "A → Z"/"Z → A", không nói rõ
 *     bấm để đổi chiều sắp xếp.
 * (5) Bảng kết quả DRG hàng loạt: th thiếu scope="col", bảng thiếu
 *     caption cho trình đọc màn hình.
 * Sửa tối thiểu theo mẫu 3: xanh đậm #003087 + trắng, vòng
 * focus-visible 2px #003087, vùng chạm tối thiểu 44px. Không đổi
 * nghiệp vụ/payload/điều hướng/testid.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const caiDat = read('src/app/cai-dat/page.tsx');
const nhatKy = read('src/app/nhat-ky/page.tsx');
const thongBao = read('src/app/thong-bao/page.tsx');
const xemTruoc = read('src/app/ho-so/xem-truoc/page.tsx');
const home = read('src/app/page.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const userDetail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
const patientSearch = read('src/components/PatientSearch.tsx');
const manageBrowse = read('src/components/ManageBrowse.tsx');
const drg = read('src/components/DrgGroupForm.tsx');

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
const LINK44 = `inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] ${FOCUS}`;

describe('MRQC r2 S3 a11y — trang/component còn lại', () => {
  it('liên kết inline liên trang tối thiểu 44px + focus mẫu 3 (cài đặt/nhật ký/thông báo/xem trước)', () => {
    for (const src of [caiDat, nhatKy, thongBao, xemTruoc]) {
      expect(src).toContain(LINK44);
      expect(src).not.toContain('className="underline"');
    }
  });

  it('trang chủ: liên kết mô-đun 44px; phân trang 44px + tên truy cập rõ trang trước/sau', () => {
    expect(home).toContain(LINK44);
    expect(home.match(/inline-flex min-h-\[44px\] items-center justify-center rounded-md border border-slate-300 px-3 hover:bg-slate-100/g)?.length).toBe(2);
    expect(home).toContain('aria-label="Trang trước cách dùng thuốc"');
    expect(home).toContain('aria-label="Trang sau cách dùng thuốc"');
    expect(home).not.toContain('className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100"');
  });

  it('người dùng: liên kết tài khoản + nút tải lại khoa 44px, Xem chi tiết riêng theo người, sắp xếp báo chiều', () => {
    expect(users).toContain(`inline-flex min-h-[44px] items-center font-mono text-[13px] font-medium text-[#003087] underline hover:text-[#00215C] ${FOCUS}`);
    expect(users).toContain(`inline-flex min-h-[44px] items-center px-2 font-medium text-[#003087] underline ${FOCUS}`);
    expect(users).toContain('aria-label={`Xem chi tiết người dùng ${text(r.name)} (${trimmedCode(r.account)})`}');
    expect(users).toContain("aria-label={`Sắp xếp tài khoản ${order === 'asc' ? 'tăng dần A đến Z' : 'giảm dần Z đến A'}, bấm để đổi chiều sắp xếp`}");
  });

  it('chi tiết người dùng: liên kết quay lại ở trạng thái lỗi 44px + focus mẫu 3', () => {
    expect(userDetail).toContain(`inline-flex min-h-[44px] items-center text-sm font-medium text-[#003087] underline hover:text-[#00215C] ${FOCUS}`);
  });

  it('chọn hồ sơ: aria-pressed theo dòng đang chọn + tên truy cập riêng theo bệnh nhân/số nhập viện', () => {
    expect(patientSearch).toContain('aria-pressed={selected === r}');
    expect(patientSearch).toContain("aria-label={`${selected === r ? 'Đang chọn' : 'Chọn hồ sơ'} ${fmt(r.Xm)}, số nhập viện ${fmt(r.Zyh)}`}");
    expect(patientSearch).toContain(FOCUS);
  });

  it('ManageBrowse: nút Xem riêng theo dòng/bảng + aria-pressed dòng đang xem chi tiết', () => {
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
    expect(manageBrowse).toContain("aria-label={`Xem chi tiết ${columns[0] ? cellText(row, columns[0]) : 'dòng'} trong ${caption}`}");
  });

  it('bảng DRG hàng loạt: caption sr-only + mọi th scope="col"', () => {
    expect(drg).toContain('<caption className="sr-only">Kết quả chạy nhóm DRG hàng loạt</caption>');
    expect(drg.match(/<th scope="col"/g)?.length).toBe(6);
  });
});
