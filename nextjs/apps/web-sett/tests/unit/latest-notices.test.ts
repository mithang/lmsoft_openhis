import { describe, expect, it } from 'vitest';
import { HOSPITAL_NOTICES, SAMPLE_BADGE, latestNotices } from '@/lib/hospital-notices';

/**
 * Tính năng #46 (Sett dot-40) — khối "Thông báo mới nhất" trên dashboard
 * vận hành (#11): tối đa 3 tin mới nhất từ trang #32 (cùng file nội dung
 * tĩnh hospital-notices.ts, không endpoint mới).
 *
 * Khóa chống bịa: hiện chỉ có 2 tin mẫu nên khối chỉ hiện 2 tin — KHÔNG
 * bịa thêm tin thứ ba cho đủ 3; khi bệnh viện thêm tin thật, khối tự hiện
 * đủ 3 tin mới nhất mà không cần sửa code (latestNotices(3) lấy đúng thứ
 * tự file). Mỗi tin hiện đều có tiêu đề + ngày (ví dụ) + tóm tắt.
 */
describe('latestNotices — khối thông báo mới nhất trên dashboard (tính năng #46)', () => {
  it('tối đa 3 tin mới nhất, theo đúng thứ tự file', () => {
    const top3 = latestNotices(3);
    expect(top3.length).toBeLessThanOrEqual(3);
    // Hiện chỉ có 2 tin mẫu — khối hiện đúng 2, không bịa tin thứ ba.
    expect(top3).toHaveLength(2);
    expect(top3).toEqual(HOSPITAL_NOTICES.slice(0, 3));
    expect(top3.map((n) => n.id)).toEqual(['lich-nghi-le', 'cong-tra-cuu-moi']);
  });

  it('mỗi tin hiện đều có tiêu đề + ngày + tóm tắt để hiển thị 1 dòng', () => {
    for (const n of latestNotices(3)) {
      expect(n.title.length).toBeGreaterThan(0);
      expect(n.dateLabel).toContain('Ngày đăng (ví dụ)');
      expect(n.summary.length).toBeGreaterThan(0);
    }
  });

  it('nhãn mẫu gắn trên khối — nội dung chưa phải thông báo chính thức', () => {
    expect(SAMPLE_BADGE).toBe('NỘI DUNG MẪU — chờ bệnh viện duyệt');
  });
});
