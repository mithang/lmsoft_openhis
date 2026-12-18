import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  HOSPITAL_NOTICES,
  NOTICES_INTERNAL_LINKS,
  NOTICES_LIMITS,
  NOTICES_PENDING_FIELDS,
  NOTICES_UPDATED,
  NOTICES_VERSION,
  SAMPLE_BADGE,
  latestNotices,
  pendingField,
} from '@/lib/hospital-notices';

/**
 * Tính năng #32 (Sett dot-23) — bảng tin / thông báo bệnh viện, trang tĩnh
 * NỘI BỘ (requireOperator, theo mẫu #16 /huong-dan và #29 /so-tay-nhan-vien).
 * Khóa chống bịa: tối đa 2 thông báo mẫu, MỖI tin đều ghi rõ là mẫu và
 * ngày đăng là ngày ví dụ; mỗi tin có phân loại + nguồn + phạm vi áp dụng;
 * không SĐT/giờ thật (không tel:, không HH:MM, không 1900/1800); không ngày
 * lễ thật cụ thể, không giờ đóng/mở khoa. 4 pending field chờ bệnh viện
 * cung cấp — không bịa giờ/SĐT/địa chỉ/tên người thật nào.
 * Link nội bộ phải trỏ tới route có thật trong apps/web-sett/src/app.
 */
describe('hospital-notices.ts — bảng tin bệnh viện (tính năng #32)', () => {
  it('tối đa 2 thông báo mẫu: 1 tin lịch nghỉ lễ + 1 tin cổng tra cứu mới', () => {
    expect(HOSPITAL_NOTICES.length).toBeLessThanOrEqual(2);
    expect(HOSPITAL_NOTICES).toHaveLength(2);
    const ids = HOSPITAL_NOTICES.map((n) => n.id);
    expect(ids).toEqual(['lich-nghi-le', 'cong-tra-cuu-moi']);
    expect(HOSPITAL_NOTICES[0].title).toContain('Lịch nghỉ lễ');
    expect(HOSPITAL_NOTICES[1].title).toContain('cổng tra cứu mới');
    for (const n of HOSPITAL_NOTICES) {
      expect(n.title.length).toBeGreaterThan(0);
      expect(n.summary.length).toBeGreaterThan(0);
    }
    // Dashboard chỉ hiện tối đa 2 tin mới nhất.
    expect(latestNotices(2)).toHaveLength(2);
    expect(latestNotices()).toHaveLength(2);
    expect(latestNotices(1)).toHaveLength(1);
  });

  it('mọi tin mẫu đều ghi rõ là mẫu; ngày đăng ghi rõ là ngày ví dụ', () => {
    expect(SAMPLE_BADGE).toBe('NỘI DUNG MẪU — chờ bệnh viện duyệt');
    for (const n of HOSPITAL_NOTICES) {
      expect(n.dateLabel).toContain('(ví dụ)');
      expect(n.dateLabel).toMatch(/Ngày đăng \(ví dụ\): \d{2}\/\d{2}\/\d{4}/);
    }
    expect(HOSPITAL_NOTICES[0].dateLabel).toBe('Ngày đăng (ví dụ): 12/12/2026');
  });

  it('mỗi tin có phân loại + nguồn + phạm vi áp dụng, ghi trung thực là mẫu', () => {
    const [holiday, portal] = HOSPITAL_NOTICES;
    expect(holiday.category).toBe('Giờ làm việc');
    expect(portal.category).toBe('Quy định');
    for (const n of HOSPITAL_NOTICES) {
      expect(n.category.length).toBeGreaterThan(0);
      // Nguồn ghi trung thực: nội dung mẫu, nguồn thật do bệnh viện cung cấp sau.
      expect(n.source).toBe('Nội dung mẫu — chờ bệnh viện duyệt');
      // Phạm vi áp dụng ghi rõ là mẫu, toàn bệnh viện.
      expect(n.scope).toBe('Phạm vi áp dụng (mẫu): toàn bệnh viện');
    }
    // 2 tin thuộc 2 phân loại khác nhau — trang nhóm tin theo phân loại.
    expect(new Set(HOSPITAL_NOTICES.map((n) => n.category)).size).toBe(2);
  });

  it('tin lịch nghỉ lễ chỉ nói chung "lịch nghỉ lễ", không ghi ngày lễ thật cụ thể nào', () => {
    const holiday = HOSPITAL_NOTICES[0];
    expect(holiday.summary).toContain('lịch nghỉ lễ');
    // Không tên lễ cụ thể (Tết, 30/4, 1/5, 2/9, Giỗ Tổ...) trong tin mẫu.
    expect(holiday.summary).not.toMatch(/Tết|30\/4|1\/5|2\/9|Giỗ Tổ|Quốc khánh|Giải phóng/);
    // Không giờ đóng/mở khoa, không số liên hệ.
    expect(holiday.summary).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    expect(holiday.summary).not.toMatch(/tel:/);
  });

  it('tin cổng tra cứu mới link tới /huong-dan (#16)', () => {
    const portal = HOSPITAL_NOTICES[1];
    expect(portal.guideHref).toBe('/huong-dan');
    expect(portal.guideLabel).toContain('Hướng dẫn bệnh nhân');
    expect(HOSPITAL_NOTICES[0].guideHref).toBe('/huong-dan');
  });

  it('4 pending field chờ bệnh viện cung cấp: giờ làm việc, SĐT, địa chỉ, người liên hệ', () => {
    expect(NOTICES_PENDING_FIELDS).toHaveLength(4);
    expect(NOTICES_PENDING_FIELDS.map((f) => f.id)).toEqual([
      'gio-lam-viec',
      'sdt-lien-he',
      'dia-chi',
      'nguoi-lien-he',
    ]);
    expect(pendingField('gio-lam-viec')?.label).toContain('Giờ làm việc');
    expect(pendingField('gio-lam-viec')?.label).toContain('giờ khám');
    expect(pendingField('gio-lam-viec')?.label).toContain('giờ thăm bệnh');
    expect(pendingField('sdt-lien-he')?.label).toContain('Số điện thoại liên hệ');
    expect(pendingField('dia-chi')?.label).toContain('Địa chỉ bệnh viện');
    expect(pendingField('nguoi-lien-he')?.label).toContain('Người liên hệ');
    expect(pendingField('nguoi-lien-he')?.label).toContain('leo thang');
    for (const f of NOTICES_PENDING_FIELDS) {
      expect(f.label.length).toBeGreaterThan(0);
      expect(f.needed.length).toBeGreaterThan(0);
    }
    expect(pendingField('khong-co')).toBeUndefined();
  });

  it('KHÔNG bịa số điện thoại / giờ thật trong toàn bộ lib (tin + giới hạn + pending field)', () => {
    const text = JSON.stringify({ HOSPITAL_NOTICES, NOTICES_LIMITS, NOTICES_PENDING_FIELDS });
    // SĐT VN: 0 + 9 chữ số (dính hoặc có dấu tách).
    expect(text).not.toMatch(/\b0\d[\s.-]?\d{3}[\s.-]?\d{4}\b/);
    // Giờ cụ thể HH:MM — không được xuất hiện.
    expect(text).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    // Không số hotline/tổng đài giả, không link tel:.
    expect(text).not.toMatch(/1900|1800/);
    expect(text).not.toMatch(/tel:/);
  });

  it('giới hạn ghi rõ: nội dung do bệnh viện cung cấp, sửa tập tin + triển khai lại, chưa có hệ thống quản trị tin, không gửi email/SMS', () => {
    const joined = NOTICES_LIMITS.join(' ');
    expect(joined).toContain('bệnh viện cung cấp');
    expect(joined).toContain('Chưa có hệ thống quản trị tin');
    expect(joined).toContain('sửa tập tin nội dung');
    expect(joined).toContain('triển khai lại');
    expect(joined).toContain('Không gửi email hay SMS');
    expect(joined).toContain(SAMPLE_BADGE);
  });

  it('mọi link nội bộ trong bảng tin trỏ tới route có thật trong src/app', () => {
    const appDir = fileURLToPath(new URL('../../src/app', import.meta.url));
    const routes = new Set(readdirSync(appDir));
    const hrefs = [
      ...NOTICES_INTERNAL_LINKS,
      ...HOSPITAL_NOTICES.map((n) => n.guideHref).filter((h): h is string => h !== null),
    ];
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      const base = href.split('#')[0];
      if (base === '/') continue;
      const segment = base.replace(/^\//, '').split('/')[0];
      expect(routes.has(segment)).toBe(true);
      expect(existsSync(join(appDir, segment, 'page.tsx'))).toBe(true);
    }
    expect(NOTICES_INTERNAL_LINKS).toEqual(
      expect.arrayContaining(['/huong-dan', '/so-tay-nhan-vien', '/thong-bao']),
    );
  });

  it('ghi ngày cập nhật + phiên bản bảng tin', () => {
    expect(NOTICES_UPDATED).toBe('12/12/2026');
    expect(NOTICES_VERSION).toBe('1.0');
  });
});
