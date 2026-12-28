import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3067 slice3 chuẩn bị demo web-base-hosp (cơ sở V2.2
 * 2d92e0555, demo tối 2026-12-30, chỉ portal đầu tiên).
 * Quy trình 6 bước: Planning (sáu chặng theo luồng quản trị thật,
 * mẫu trình diễn HIS/EMR) → Review (senior tự phê duyệt: mười
 * phút, không nút/số liệu giả, ZZFAKE rõ ràng, không qua portal
 * khác) → Development (docs/kich-ban-demo-6-chang-dot3067.md +
 * khóa này) → Testing (khóa đối chiếu sáu chặng/mười sáu màn
 * ảnh/ZZFAKE/checklist; không live/login/build) → Review
 * (web-checker chạy lại sáu chặng + idle + ảnh trên bản dựng
 * hiện tại) → Publishing (commit cục bộ chờ parent; không
 * merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs/kich-ban-demo-6-chang-dot3067.md'),
  'utf8',
);
const shots = readFileSync(
  join(appRoot, 'scripts/demo-screenshots.mjs'),
  'utf8',
);

describe('dot-3067 kịch bản demo sáu chặng', () => {
  it('đủ sáu chặng đúng thứ tự luồng quản trị thật', () => {
    const stages = [
      'Chặng 1 — Đăng nhập và trang chủ',
      'Chặng 2 — Tổ chức, con người và phân quyền',
      'Chặng 3 — Dữ liệu cơ bản dùng chung',
      'Chặng 4 — Thanh toán: hạng mục phí và giường bệnh',
      'Chặng 5 — Thông báo và hội chẩn',
      'Chặng 6 — Kết, khung điện thoại và bước tiếp theo',
    ];
    let at = -1;
    for (const stage of stages) {
      const next = doc.indexOf(stage);
      expect(next, stage).toBeGreaterThan(at);
      at = next;
    }
    for (const route of [
      '/login',
      '/gioi-thieu',
      '/to-chuc/khoa-phong',
      '/to-chuc/nhan-vien',
      '/to-chuc/vai-tro',
      '/du-lieu-co-ban/thuoc',
      '/du-lieu-co-ban/chan-doan',
      '/thanh-toan/hang-muc-phi',
      '/thanh-toan/giuong-benh',
      '/thong-bao',
      '/he-thong/tu-van',
    ]) {
      expect(doc, route).toContain(route);
    }
  });

  it('mỗi chặng có máy tính, điện thoại, ảnh dự phòng và ZZFAKE', () => {
    const parts = doc.split(/### Chặng \d/).slice(1);
    expect(parts).toHaveLength(6);
    for (const part of parts) {
      expect(part).toContain('Máy tính');
      expect(part).toContain('Điện thoại');
      expect(part).toContain('Ảnh dự phòng');
      expect(part).toContain('ZZFAKE');
      expect(part).toContain('Kỳ vọng');
    }
    expect(doc).toContain('1440×900');
    expect(doc).toContain('390×844');
  });

  it('slug ảnh trong kịch bản khớp mười sáu màn của script chụp', () => {
    const slugs = [...shots.matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
    expect(slugs).toHaveLength(16);
    for (const slug of slugs) {
      expect(doc, slug).toContain(slug);
    }
    expect(doc).toContain('ba mươi hai ảnh');
  });
});

describe('dot-3067 ZZFAKE rõ ràng và checklist sẵn sàng', () => {
  it('liệt kê dòng ZZFAKE sẽ xuất hiện và câu nói rõ dữ liệu giả', () => {
    for (const needle of [
      'ZZFAKE137',
      'ZZFAKE_TOP',
      'ZZFAKE169A/B',
      'ZZFAKE_ROOT',
      'ZZFAKE_MENU_A/B',
      'ZZFAKE3036_DEMO',
      'dữ liệu giả để trình',
      'dọn sạch đếm về không trước go-live',
      'Không bấm lưu trên biểu mẫu dữ liệu thật',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('idle và ảnh phải chạy lại trên bản dựng hiện tại, không suy đạt từ bằng chứng cũ', () => {
    expect(doc).toContain('Phiên để yên (idle)');
    expect(doc).toContain('mười hai phút');
    expect(doc).toContain('không đăng nhập thêm');
    expect(doc).toContain('không suy đạt');
    expect(doc).toContain('NHÀ THUỐC - THUỐC - BẢO TRÌ');
    expect(doc).toContain('favicon');
  });

  it('checklist GO đủ mục và không tự tuyên bố sẵn sàng', () => {
    for (const needle of [
      'Checklist sẵn sàng demo (GO / chưa GO)',
      'Đăng nhập một lần thành công',
      'Pilot gstack trên đúng sáu chặng',
      'tập dượt trọn kịch bản mười phút',
      'tiếng Việt có dấu đầy đủ',
      'chưa sẵn sàng demo',
    ]) {
      expect(doc, needle).toContain(needle);
    }
    // Slice chuẩn bị không tự đánh dấu đạt mục cần chạy trực tiếp.
    expect(doc).not.toContain('- [x]');
    expect(doc).toContain('không tự đánh dấu đạt');
  });
});
