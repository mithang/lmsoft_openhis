import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 92 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * top bar #003087, menu ngang không sidebar, trắng nghiêm túc
 * một xanh, content full màn hình, tiếng Việt có dấu.
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét nền c4d35d064, 52 tệp .tsx trong
 * src/app): bảng màu/gradient/chữ nhỏ/max-w/focus ring đã sạch
 * qua các vòng trước (một xanh #003087, đỏ #B91C1C chỉ trạng
 * thái lỗi/khóa, shadow-none 183/183, rounded-sm ngoài chấm
 * trạng thái, không dark:/print:/active: lệch chuẩn). Khuyết
 * thật còn sót ở tiêu đề trang: 38 trang page.tsx nhưng chỉ
 * đổi mật khẩu khai metadata.title riêng ('Đổi mật khẩu |
 * Base Web'); 36 trang hiển thị còn lại dùng chung tiêu đề
 * chung của layout 'Base Web — Quản trị dữ liệu cơ sở |
 * Viet HIS' nên thẻ trình duyệt, lịch sử, dấu trang và thông
 * báo tiêu đề của trình đọc màn hình không phân biệt được
 * trang nào — quản trị HIS mở nhiều thẻ cùng lúc rất dễ thao
 * tác nhầm trang. Không có document.title nào trong src để bù.
 * Senior tự duyệt: mỗi trang hiển thị khai metadata.title
 * tĩnh đúng tên trang đang hiện trên giao diện (H1 hoặc prop
 * title của CatalogPageShell/hero) + hậu tố ' | Base Web'
 * theo tiền lệ đổi mật khẩu; trang chi tiết động dùng tên
 * chung của loại bản ghi (không ghép mã/tài khoản vào tiêu
 * đề để tránh lộ định danh trên thẻ/lịch sử); trang redirect
 * lien-he-cach-dung không hiển thị giao diện nên không khai.
 * Không đổi nghiệp vụ/API/route/data-testid/aria/nội dung
 * hiển thị. Chưa kiểm trình duyệt trong slice — web-checker
 * xác nhận sau hợp nhất.
 */
const appDir = join(process.cwd(), 'src/app');
const pageFiles: string[] = [];
const walk = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name === 'page.tsx') pageFiles.push(full);
  }
};
walk(appDir);
const pages = new Map(
  pageFiles.map((file) => [
    relative(appDir, file).replaceAll('\\', '/'),
    readFileSync(file, 'utf8'),
  ]),
);

/** Tên trang đúng như đang hiển thị trên giao diện từng trang. */
const EXPECTED_TITLES: Record<string, string> = {
  'page.tsx': 'Trang chủ — Quản trị dữ liệu cơ sở',
  'login/page.tsx': 'Đăng nhập',
  'gioi-thieu/page.tsx': 'Giới thiệu nền tảng Newtouch',
  'tu-dien/page.tsx': 'Quản lý từ điển',
  'cau-hinh-toan-cuc/page.tsx': 'Cấu hình toàn cục',
  'doi-mat-khau/page.tsx': 'Đổi mật khẩu',
  'co-so/page.tsx': 'Quản lý cơ sở',
  'co-so/chi-tiet/page.tsx': 'Chi tiết cơ sở',
  'co-so/ung-dung/page.tsx': 'Ứng dụng của cơ sở',
  'ung-dung/page.tsx': 'Ứng dụng hệ thống',
  'ung-dung/co-so/page.tsx': 'Cơ sở của ứng dụng',
  'danh-muc-thuoc/page.tsx': 'Danh mục thuốc',
  'danh-muc-thuoc/[ypCode]/page.tsx': 'Chi tiết thuốc',
  'danh-muc-thu-phi/page.tsx': 'Danh mục thu phí',
  'danh-muc-thu-phi/[sfxmCode]/page.tsx': 'Chi tiết hạng mục thu phí',
  'quan-tri/nguoi-dung/page.tsx': 'Quản trị người dùng',
  'quan-tri/nguoi-dung/[account]/page.tsx': 'Hồ sơ người dùng',
  'phuc-hoi/khoan-thu/page.tsx': 'Khoản thu phục hồi',
  'phuc-hoi/phan-loai-phi/page.tsx': 'Phân loại phí phục hồi',
  'du-lieu-co-ban/cach-dung-thuoc/page.tsx': 'Cách dùng thuốc',
  'du-lieu-co-ban/chan-doan/page.tsx': 'Danh mục chẩn đoán hệ thống',
  'du-lieu-co-ban/chuc-vu/page.tsx': 'Chức vụ',
  'du-lieu-co-ban/chung-hau-dong-y/page.tsx': 'Chứng hậu Đông y',
  'du-lieu-co-ban/dan-toc/page.tsx': 'Dân tộc',
  'du-lieu-co-ban/dang-bao-che/page.tsx': 'Dạng bào chế thuốc',
  'du-lieu-co-ban/don-vi-thuoc/page.tsx': 'Đơn vị thuốc',
  'du-lieu-co-ban/khoa/page.tsx': 'Khoa',
  'du-lieu-co-ban/khu-benh/page.tsx': 'Khu bệnh',
  'du-lieu-co-ban/ma-loi/page.tsx': 'Đối chiếu mã lỗi',
  'du-lieu-co-ban/nhom-thu-phi/page.tsx': 'Nhóm thu phí',
  'du-lieu-co-ban/phan-loai-thuoc/page.tsx': 'Phân loại thuốc',
  'du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx': 'Phương thức nhập/xuất thuốc',
  'du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx': 'Phương thức trả tiền mặt',
  'du-lieu-co-ban/quoc-tich/page.tsx': 'Quốc tịch',
  'du-lieu-co-ban/sys-items/page.tsx': 'Từ điển dùng chung',
  'du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx': 'Tính chất bệnh nhân',
  'du-lieu-co-ban/vi-tri/page.tsx': 'Vị trí hệ thống',
};

/** Trang chỉ redirect, không hiển thị giao diện: không khai tiêu đề. */
const REDIRECT_ONLY = 'du-lieu-co-ban/dang-bao-che/lien-he-cach-dung/page.tsx';

describe('vòng 92 S2 — mỗi trang hiển thị có tiêu đề thẻ riêng, tiếng Việt có dấu', () => {
  it('phủ đủ mọi page.tsx: 37 trang hiển thị + 1 trang redirect', () => {
    expect(pages.size).toBe(38);
    expect(Object.keys(EXPECTED_TITLES)).toHaveLength(37);
    for (const rel of pages.keys()) {
      if (rel === REDIRECT_ONLY) continue;
      expect(EXPECTED_TITLES, rel).toHaveProperty(rel);
    }
  });

  it('mọi trang hiển thị khai metadata.title đúng tên trang + hậu tố Base Web', () => {
    const offenders: string[] = [];
    for (const [rel, name] of Object.entries(EXPECTED_TITLES)) {
      const text = pages.get(rel) ?? '';
      const expected = `title: '${name} | Base Web'`;
      if (!text.includes("import type { Metadata } from 'next';")) {
        offenders.push(`${rel}: thiếu import Metadata`);
      }
      if (!text.includes('export const metadata: Metadata = {')) {
        offenders.push(`${rel}: thiếu export metadata`);
      }
      if (!text.includes(expected)) {
        offenders.push(`${rel}: thiếu ${expected}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('tiêu đề từng trang là duy nhất, không trang nào trùng tiêu đề chung của layout', () => {
    const titles = Object.values(EXPECTED_TITLES);
    expect(new Set(titles).size).toBe(titles.length);
    for (const [rel, text] of pages) {
      expect(text, rel).not.toContain(
        "title: 'Base Web — Quản trị dữ liệu cơ sở | Viet HIS'",
      );
    }
  });

  it('trang redirect không khai metadata và vẫn chỉ redirect', () => {
    const text = pages.get(REDIRECT_ONLY) ?? '';
    expect(text).not.toContain('export const metadata');
    expect(text).toContain("redirect('/du-lieu-co-ban/dang-bao-che?tab=lien-he-cach-dung')");
  });
});
