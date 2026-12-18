import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  INTRO_INTERNAL_LINKS,
  INTRO_LIMITS,
  INTRO_PENDING_FIELDS,
  INTRO_SAMPLE_BADGE,
  INTRO_UPDATED,
  INTRO_VERSION,
  introPendingField,
} from '@/lib/hospital-intro';

/**
 * Tính năng #48 (Sett dot-43) — trang giới thiệu bệnh viện, trang tĩnh
 * NỘI BỘ (requireOperator, theo mẫu #16 /huong-dan và #32 /thong-bao).
 * Khóa chống bịa: 5 pending field chờ bệnh viện cung cấp (tên các khoa,
 * giờ làm việc, địa chỉ, SĐT, sơ đồ đến viện) — không bịa giờ/SĐT/địa
 * chỉ/tên khoa/tên bệnh viện/tuyến đường thật nào; không tel:, không
 * HH:MM, không 1900/1800. Link nội bộ phải trỏ tới route có thật trong
 * apps/web-sett/src/app. Phiên bản + ngày cập nhật phải có.
 */
describe('hospital-intro.ts — trang giới thiệu bệnh viện (tính năng #48)', () => {
  it('đủ 5 pending field chờ bệnh viện điền, mỗi field có nhãn + mô tả cần điền', () => {
    expect(INTRO_PENDING_FIELDS).toHaveLength(5);
    const ids = INTRO_PENDING_FIELDS.map((f) => f.id);
    expect(ids).toEqual([
      'danh-sach-khoa',
      'gio-lam-viec',
      'dia-chi',
      'sdt-lien-he',
      'so-do-den-vien',
    ]);
    for (const f of INTRO_PENDING_FIELDS) {
      expect(f.label.length).toBeGreaterThan(0);
      expect(f.needed.length).toBeGreaterThan(0);
      expect(introPendingField(f.id)).toEqual(f);
    }
    expect(introPendingField('khong-co')).toBeUndefined();
  });

  it('không có SĐT / giờ làm việc / địa chỉ / tên khoa thật nào trong lib', () => {
    const haystack = JSON.stringify(INTRO_PENDING_FIELDS) + JSON.stringify(INTRO_LIMITS);
    expect(haystack).not.toContain('tel:');
    expect(haystack).not.toMatch(/\d{1,2}:\d{2}/);
    expect(haystack).not.toMatch(/1900|1800/);
    expect(haystack).not.toMatch(/0\d{9,10}/);
    // Không tên khoa cụ thể, không tên bệnh viện, không tên đường cụ thể
    // ("đường đến bệnh viện" trong mô tả chung không phải tên đường — chỉ
    // khóa tên đường riêng như "đường Nguyễn Văn Linh").
    expect(haystack).not.toMatch(/Khoa Nội|Khoa Ngoại|Khoa Nhi/);
    expect(haystack).not.toMatch(/Bệnh viện [A-ZÀ-Ỹ]/);
    expect(haystack).not.toMatch(
      /đường (Nguyễn|Trần|Lê|Phạm|Hoàng|Võ|Lý|Đinh|Bùi|Đỗ|Hồ|Ngô|Dương|Bạch|Quang Trung|Cách Mạng)/,
    );
  });

  it('badge mẫu + phiên bản + ngày cập nhật phải có', () => {
    expect(INTRO_SAMPLE_BADGE).toBe('NỘI DUNG MẪU — chờ bệnh viện duyệt');
    expect(INTRO_VERSION).toBe('1.0');
    expect(INTRO_UPDATED).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });

  it('giới hạn thật ghi rõ: chưa có nội dung thật, chưa có hệ thống quản trị nội dung, trùng trang hướng dẫn/bảng tin', () => {
    expect(INTRO_LIMITS.length).toBeGreaterThanOrEqual(3);
    const joined = INTRO_LIMITS.join(' ');
    expect(joined).toContain('chưa có nội dung thật');
    expect(joined).toContain('Chưa có hệ thống quản trị nội dung');
    expect(joined).toContain('Nội dung riêng của bệnh viện');
    expect(joined).toContain('Nội dung riêng của bệnh viện');
  });

  it('link nội bộ phải trỏ tới route có thật trong apps/web-sett/src/app', () => {
    const appDir = join(
      fileURLToPath(new URL('.', import.meta.url)),
      '..',
      '..',
      'src',
      'app',
    );
    expect(INTRO_INTERNAL_LINKS).toContain('/huong-dan');
    expect(INTRO_INTERNAL_LINKS).toContain('/thong-bao');
    expect(INTRO_INTERNAL_LINKS).toContain('/gioi-thieu');
    for (const href of INTRO_INTERNAL_LINKS) {
      const page = join(appDir, href.slice(1), 'page.tsx');
      expect(existsSync(page), `route ${href} phải có page.tsx`).toBe(true);
    }
  });
});
