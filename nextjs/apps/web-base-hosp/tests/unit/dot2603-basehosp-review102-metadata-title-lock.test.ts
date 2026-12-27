import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2603 (review102 X-21 residual metadata title, slice1): dot-2602
 * nêu 67/68 page chưa có metadata title riêng — mọi trang dùng chung
 * title root layout, screen reader/tab trình duyệt không phân biệt
 * được trang (WCAG 2.2 AA 2.4.2 Page Titled). Cả 68 page đều là
 * Server Component (không 'use client') nên export metadata tĩnh
 * ngay trong page.tsx, không cần layout.tsx con.
 *
 * Nghiên cứu app tương tự (Planning → Review, senior tự approve):
 * Next.js App Router Metadata API — title riêng từng route, hậu tố
 * thương hiệu nhất quán; HIS/admin nội bộ đặt tên trang trước để tab
 * hẹp vẫn đọc được. Tiền lệ trong portal: forbidden/page.tsx
 * '403 — Không có quyền truy cập | Base HOSP'. Chốt mẫu
 * '<Tên trang> | Base HOSP', tên trang = h1 hiển thị trên trang
 * (đã đối chiếu parity gốc/menu ở các vòng trước) để title khớp
 * heading người dùng nhìn thấy; ngoại lệ ghi rõ: trang chủ dùng
 * nhãn menu 'Trang tổng quan' (h1 'Trang chủ — Quản trị bệnh
 * viện' trùng hậu tố), giới thiệu bỏ '— Base HOSP' trong h1,
 * login 'Đăng nhập' (không h1 tĩnh), chi tiết người dùng (h1 động
 * theo tài khoản) dùng 'Chi tiết người dùng'. Không đổi root layout
 * sang title.template (sẽ nhân đôi hậu tố ở forbidden và đổi title
 * mọi route ngoài phạm vi), không đổi logic/UI/nội dung trang.
 * Residual: Shell.tsx aside region (parent) + live tab/title thật
 * thuộc web-checker — X-21 giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const appDir = join(appRoot, 'src/app');

/** Title kỳ vọng từng page (đường dẫn tương đối src/app). */
const EXPECTED: Record<string, string> = {
  'chon-co-so/page.tsx': 'Chọn cơ sở y tế | Base HOSP',
  'doi-mat-khau/page.tsx': 'Đổi mật khẩu | Base HOSP', // dot-2879
  'du-lieu-co-ban/cach-dung-thuoc/page.tsx': 'Cách dùng thuốc | Base HOSP',
  'du-lieu-co-ban/chan-doan/page.tsx': 'Danh mục chẩn đoán | Base HOSP',
  'du-lieu-co-ban/chung-hau-dong-y/page.tsx': 'Chứng hậu Đông y | Base HOSP',
  'du-lieu-co-ban/cua-so-phat-thuoc/page.tsx': 'Cửa sổ phát thuốc | Base HOSP',
  'du-lieu-co-ban/dan-toc/page.tsx': 'Dân tộc | Base HOSP',
  'du-lieu-co-ban/dang-bao-che/page.tsx': 'Dạng bào chế thuốc | Base HOSP',
  'du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]/page.tsx': 'Chi tiết hạng mục thu phí | Base HOSP',
  'du-lieu-co-ban/danh-muc-thu-phi/page.tsx': 'Danh mục hạng mục thu phí | Base HOSP',
  'du-lieu-co-ban/danh-muc-thuoc/[ypCode]/page.tsx': 'Chi tiết thuốc | Base HOSP',
  'du-lieu-co-ban/danh-muc-thuoc/page.tsx': 'Danh mục thuốc | Base HOSP',
  'du-lieu-co-ban/don-thuoc-dien-tu/page.tsx': 'Quản lý thuốc đơn điện tử | Base HOSP',
  'du-lieu-co-ban/don-vi-thuoc/page.tsx': 'Đơn vị thuốc | Base HOSP',
  'du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx': 'Danh sách khoa dược mở | Base HOSP',
  'du-lieu-co-ban/khoa-duoc/page.tsx': 'Khoa dược | Base HOSP',
  'du-lieu-co-ban/loai-khang-sinh/page.tsx': 'Tra cứu loại kháng sinh | Base HOSP',
  'du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]/page.tsx': 'Chi tiết nhà cung cấp | Base HOSP',
  'du-lieu-co-ban/nha-cung-cap-thuoc/page.tsx': 'Nhà cung cấp thuốc | Base HOSP',
  'du-lieu-co-ban/phan-loai-thuoc/page.tsx': 'Phân loại thuốc | Base HOSP',
  'du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx': 'Phương thức nhập/xuất thuốc | Base HOSP',
  'du-lieu-co-ban/quoc-tich/page.tsx': 'Quốc tịch | Base HOSP',
  'du-lieu-co-ban/thuoc/page.tsx': 'Thuốc (danh mục) | Base HOSP',
  'du-lieu-co-ban/vat-tu/page.tsx': 'Danh mục vật tư | Base HOSP',
  'forbidden/page.tsx': '403 — Không có quyền truy cập | Base HOSP',
  'gioi-thieu/page.tsx': 'Giới thiệu nền tảng | Base HOSP',
  'he-thong/bao-cao/page.tsx': 'Quản lý báo cáo | Base HOSP',
  'he-thong/cau-hinh-toan-cuc/page.tsx': 'Cấu hình toàn cục | Base HOSP',
  'he-thong/dang-ky-truy-cap/page.tsx': 'Đăng ký truy cập | Base HOSP',
  'he-thong/thu-vien-chung/page.tsx': 'Thư viện dùng chung | Base HOSP',
  'he-thong/tu-van/page.tsx': 'Hội chẩn / Tư vấn | Base HOSP',
  'login/page.tsx': 'Đăng nhập | Base HOSP',
  'page.tsx': 'Trang tổng quan | Base HOSP',
  'phuc-hoi/doi-chieu-hang-muc/page.tsx': 'Đối chiếu hạng mục | Base HOSP',
  'phuc-hoi/hang-muc-phi/page.tsx': 'Hạng mục phí phục hồi | Base HOSP',
  'phuc-hoi/phan-loai-phi/page.tsx': 'Phân loại phí phục hồi | Base HOSP',
  'san-pham/don-vi-san-pham/page.tsx': 'Đơn vị sản phẩm | Base HOSP',
  'san-pham/loai-san-pham/page.tsx': 'Loại sản phẩm | Base HOSP',
  'san-pham/phuong-thuc-nhap-xuat/page.tsx': 'Phương thức nhập/xuất | Base HOSP',
  'thanh-toan/co-so-bao-hiem-y-te/page.tsx': 'Cơ sở dữ liệu BHYT | Base HOSP',
  'thanh-toan/danh-muc-phan-loai-phi/page.tsx': 'Danh mục phân loại phí | Base HOSP',
  'thanh-toan/du-lieu-bao-hiem-y-te/page.tsx': 'Dữ liệu BHYT | Base HOSP',
  'thanh-toan/giuong-benh/page.tsx': 'Giường bệnh | Base HOSP',
  'thanh-toan/hang-muc-phi/page.tsx': 'Hạng mục phí | Base HOSP',
  'thanh-toan/khu-phong/page.tsx': 'Khu / Buồng bệnh | Base HOSP',
  'thanh-toan/phan-loai-bao-hiem-nong-nghiep/page.tsx': 'Phân loại BH nông nghiệp | Base HOSP',
  'thanh-toan/phan-loai-phi/page.tsx': 'Phân loại phí (cây) | Base HOSP',
  'thanh-toan/phan-loai-phi-benh-an/page.tsx': 'Phân loại phí bệnh án | Base HOSP',
  'thanh-toan/phong-benh/page.tsx': 'Phòng bệnh | Base HOSP',
  'thanh-toan/quan-he-phan-loai-phi/page.tsx': 'Quan hệ loại phí | Base HOSP',
  'thanh-toan/quan-he-uy-quyen-thuoc/page.tsx': 'Quan hệ ủy quyền thuốc | Base HOSP',
  'thanh-toan/tan-suat-y-lenh/page.tsx': 'Tần suất y lệnh | Base HOSP',
  'thanh-toan/uy-quyen-thuoc/page.tsx': 'Ủy quyền thuốc | Base HOSP',
  'thong-bao/page.tsx': 'Thông báo hệ thống | Base HOSP',
  'to-chuc/chuc-vu/page.tsx': 'Chức vụ | Base HOSP',
  'to-chuc/du-an/page.tsx': 'Dự án / gói mẫu | Base HOSP',
  'to-chuc/khoa-phong/page.tsx': 'Khoa / Phòng | Base HOSP',
  'to-chuc/menu/page.tsx': 'Menu chức năng | Base HOSP',
  'to-chuc/nguoi-dung/[account]/page.tsx': 'Chi tiết người dùng | Base HOSP',
  'to-chuc/nguoi-dung/page.tsx': 'Người dùng hệ thống | Base HOSP',
  'to-chuc/nhan-vien/page.tsx': 'Nhân viên | Base HOSP',
  'to-chuc/nut-chuc-nang/page.tsx': 'Nút chức năng | Base HOSP',
  'to-chuc/page.tsx': 'Quản lý tổ chức | Base HOSP',
  'to-chuc/phan-quyen/page.tsx': 'Phân quyền vai trò | Base HOSP',
  'to-chuc/to-hop/page.tsx': 'Tổ hợp (mẫu gộp) | Base HOSP',
  'to-chuc/ung-dung/page.tsx': 'Ứng dụng hệ thống | Base HOSP',
  'to-chuc/vai-tro/page.tsx': 'Vai trò | Base HOSP',
  'tu-dien/loai-tu-dien/page.tsx': 'Loại từ điển | Base HOSP',
  'tu-dien/page.tsx': 'Quản lý từ điển | Base HOSP',
};

function listPages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listPages(full);
    return name === 'page.tsx' ? [relative(appDir, full)] : [];
  });
}

describe('dot-2603 metadata title từng trang (X-21)', () => {
  it('quét đủ 69 page và bảng kỳ vọng khớp đúng tập page (dot-2879)', () => {
    const pages = listPages(appDir).sort();
    expect(pages).toHaveLength(69);
    expect(Object.keys(EXPECTED).sort()).toEqual(pages);
  });

  it('mọi page export metadata title tiếng Việt đúng tên trang', () => {
    for (const [rel, title] of Object.entries(EXPECTED)) {
      const src = readFileSync(join(appDir, rel), 'utf8');
      expect(src, rel).toContain('export const metadata: Metadata = {');
      expect(src, rel).toContain(`title: '${title}'`);
      expect(src, rel).toContain("import type { Metadata } from 'next';");
    }
  });

  it('không page nào là client component (metadata chỉ ở server)', () => {
    for (const rel of Object.keys(EXPECTED)) {
      const src = readFileSync(join(appDir, rel), 'utf8');
      expect(src.slice(0, 200), rel).not.toMatch(/['"]use client['"]/);
    }
  });

  it('title không trùng nhau và không chứa CJK', () => {
    const titles = Object.values(EXPECTED);
    expect(new Set(titles).size).toBe(titles.length);
    for (const title of titles) {
      expect(title).not.toMatch(/[\u3400-\u9fff]/);
      expect(title.endsWith(' | Base HOSP')).toBe(true);
    }
  });

  it('root layout giữ title mặc định + robots noindex (hồi quy)', () => {
    const layout = readFileSync(join(appDir, 'layout.tsx'), 'utf8');
    expect(layout).toContain(
      "title: 'Base HOSP — Quản trị bệnh viện | Viet HIS'",
    );
    expect(layout).toContain('robots: { index: false, follow: false }');
  });
});
