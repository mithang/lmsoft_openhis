import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 46 — S2 UI mẫu 3 (header #003087, menu ngang, không
 * sidebar, trắng chủ đạo), rà tại nền c9fc0211c:
 * - Thông tin cá nhân: lỗi hồ sơ (profileError, thông điệp máy
 *   chủ có thể là chuỗi liền dài) đặt trần trong AppAlert dùng
 *   chung — AppAlert không có lớp bẻ chuỗi nên tràn ngang
 *   mobile (LoginForm đã bọc span bẻ mọi ký tự từ trước); lỗi
 *   vai trò chỉ break-words; mã ngôn ngữ 'EN'/'En' (cột char đệm
 *   hoa/thường) hiện mã thô dưới nhãn Ngôn ngữ thay vì Tiếng
 *   Anh như 'en'; hai liên kết phiên thiếu sàn ngang 44px +
 *   co/bẻ dòng ở màn rất hẹp.
 * - Chọn cơ sở: lỗi tải danh sách cơ sở (getOrgList) bị nuốt —
 *   tên cơ sở hiện "— (chưa xác định được từ dữ liệu trả về)"
 *   như thể dữ liệu trống, không nói là tải lỗi; ghi chú lỗi
 *   tải danh sách chuyển cơ sở bảo "tải lại trang" nhưng trang
 *   không có nút/liên kết tải lại nào (mobile phải tự reload
 *   trình duyệt); khung cơ sở hiện tại + ghi chú thiếu
 *   min-w-0/max-w-full/bẻ chuỗi liền như khung anh em.
 * - Liên kết inline liên trang (cài đặt/nhật ký/thông báo/xem
 *   trước) chỉ min-h-[44px]: thiếu sàn ngang 44px và
 *   max-w-full/bẻ chuỗi liền như liên kết điều hướng vòng 26.
 * Mẫu 3 giữ nguyên: một xanh #003087, trắng, không gradient.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const personal = read('src/app/thong-tin-ca-nhan/page.tsx');
const chonCoSo = read('src/app/chon-co-so/page.tsx');
const ANYWHERE = 'break-words [overflow-wrap:anywhere]';

describe('MRQC r46 S2 — thông tin cá nhân: lỗi bẻ chuỗi liền, ngôn ngữ EN, đích chạm phiên', () => {
  it('lỗi hồ sơ bọc span bẻ mọi ký tự trong AppAlert (AppAlert dùng chung không tự bẻ)', () => {
    expect(personal).toContain(
      `<span className="block min-w-0 max-w-full ${ANYWHERE}">`,
    );
    expect(personal).toContain('{profileError} Thông tin phiên ở dưới');
  });

  it('lỗi vai trò bẻ mọi ký tự + co ngang như khối lỗi anh em', () => {
    expect(personal).toContain(
      `<p role="alert" className="min-w-0 max-w-full ${ANYWHERE} text-sm text-slate-800">`,
    );
    expect(personal).not.toContain('<p role="alert" className="break-words text-sm text-slate-800">');
  });

  it("mã ngôn ngữ 'EN'/'En' cũng là Tiếng Anh, mã lạ giữ nguyên, rỗng là —", () => {
    expect(personal).toContain("languageCode.toLowerCase() === 'en' ? 'Tiếng Anh' : text(languageCode)");
    expect(personal).not.toContain("languageCode === 'en' ? 'Tiếng Anh'");
  });

  it('hai liên kết phiên đích chạm 44px hai chiều + co/bẻ dòng màn hẹp', () => {
    const cls =
      `className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center ${ANYWHERE} rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"`;
    expect(personal.split(cls).length - 1).toBe(2);
  });
});

describe('MRQC r46 S2 — chọn cơ sở: lỗi tải danh sách cơ sở không bị nuốt thành dữ liệu trống', () => {
  it('getOrgList lỗi mà chưa xác định được tên thì nói rõ là lỗi tải', () => {
    expect(chonCoSo).toContain('orgListResult.loadError && !orgName');
    expect(chonCoSo).toContain(
      'Chưa tải được danh sách cơ sở từ hệ thống gốc nên chưa xác định được tên cơ sở hiện tại; dấu gạch ở trên không có nghĩa là cơ sở không có tên.',
    );
  });

  it('có liên kết tải lại trang đích chạm 44px khi một trong hai danh sách tải lỗi', () => {
    expect(chonCoSo).toContain('switchableResult.loadError || orgListResult.loadError');
    expect(chonCoSo).toContain('href="/chon-co-so"');
    expect(chonCoSo).toContain('Tải lại trang chọn cơ sở');
    expect(chonCoSo).toContain(
      `className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center ${ANYWHERE} rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#003087] hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"`,
    );
  });

  it('khung cơ sở hiện tại + ghi chú co ngang, bẻ chuỗi liền', () => {
    expect(chonCoSo).toContain(
      '<div className="mt-4 min-w-0 max-w-full rounded-md border border-slate-300 bg-white p-4" data-testid="current-org">',
    );
    expect(chonCoSo).toContain(
      `<p className="mt-3 min-w-0 max-w-full ${ANYWHERE} text-sm text-slate-600" role={switchableResult.loadError ? 'alert' : undefined}>`,
    );
  });
});

describe('MRQC r46 S2 — liên kết inline liên trang sàn ngang 44px + co/bẻ dòng', () => {
  it('cài đặt/nhật ký/thông báo/xem trước giữ LINK44 vòng 2 và thêm sàn ngang/co ngang', () => {
    const link44 =
      'inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
    for (const p of [
      'src/app/cai-dat/page.tsx',
      'src/app/nhat-ky/page.tsx',
      'src/app/thong-bao/page.tsx',
      'src/app/ho-so/xem-truoc/page.tsx',
    ]) {
      const src = read(p);
      expect(src, p).toContain(link44);
      expect(src, p).toContain(`${link44} min-w-[44px] max-w-full ${ANYWHERE}"`);
    }
  });

  it('mẫu 3 giữ nguyên: không sidebar/gradient trong các file đã sửa', () => {
    for (const src of [personal, chonCoSo]) {
      expect(src).not.toContain('<aside');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
    }
  });
});
