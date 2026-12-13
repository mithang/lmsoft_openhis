import { describe, expect, it } from 'vitest';
import {
  BEFORE_VISIT_DOCS,
  BHYT_DOCS,
  BHYT_INVALID_CASES,
  BHYT_SPECIAL_CASES,
  BHYT_STEPS,
  GUIDE_FAQ,
  GUIDE_LIMITS,
  GUIDE_SOURCES,
  GUIDE_UPDATED,
  INPATIENT_BRING,
  INPATIENT_DONT_BRING,
  PENDING_FIELDS,
  pendingField,
} from '@/lib/patient-guide';

/**
 * Tính năng #16 (dot-15) — nội dung tĩnh đã đối chiếu nguồn live 2026-12-12:
 * - Quy trình 7 bước: Bệnh viện Bạc Hà.
 * - Giấy tờ BHYT NĐ 188/2025/NĐ-CP: BHXH Việt Nam.
 * Khóa chống bịa: nội dung riêng của bệnh viện (giờ, SĐT, địa chỉ) chỉ tồn
 * tại dưới dạng pending field, không có giá trị thật nào trong file lib.
 */
describe('patient-guide.ts — hướng dẫn bệnh nhân (tính năng #16)', () => {
  it('quy trình khám BHYT đúng 7 bước, khớp nguồn Bạc Hà', () => {
    expect(BHYT_STEPS).toHaveLength(7);
    expect(BHYT_STEPS[0].title).toContain('Lấy số thứ tự');
    expect(BHYT_STEPS[1].title).toContain('Tiếp nhận khám BHYT');
    expect(BHYT_STEPS[2].title).toContain('phòng khám chuyên khoa');
    expect(BHYT_STEPS[3].title).toContain('Thanh toán chi phí');
    expect(BHYT_STEPS[4].title).toContain('xét nghiệm cận lâm sàng');
    expect(BHYT_STEPS[5].title).toContain('Quay lại phòng khám');
    expect(BHYT_STEPS[6].title).toContain('Lĩnh thuốc BHYT');
    for (const s of BHYT_STEPS) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.detail.length).toBeGreaterThan(0);
    }
  });

  it('giấy tờ BHYT nêu đúng CCCD/VNeID mức 2 + thẻ điện tử/bản giấy (NĐ 188/2025)', () => {
    const joined = BHYT_DOCS.join(' ');
    expect(joined).toContain('VNeID');
    expect(joined).toContain('mức độ 2');
    expect(joined).toContain('Thẻ BHYT bản điện tử hoặc bản giấy');
    expect(BHYT_SPECIAL_CASES.map((c) => c.title)).toContain('Trẻ em dưới 6 tuổi');
    expect(BHYT_SPECIAL_CASES.map((c) => c.title)).toContain('Cấp cứu');
    expect(BHYT_INVALID_CASES).toContain('Hết thời hạn sử dụng.');
    expect(BHYT_INVALID_CASES).toContain('Thẻ bị tẩy xóa, sửa chữa.');
  });

  it('đủ 4 nhóm nội dung theo spec #16 (trước khám / nằm viện / BHYT / FAQ)', () => {
    expect(BEFORE_VISIT_DOCS.length).toBeGreaterThanOrEqual(5);
    expect(BEFORE_VISIT_DOCS.join(' ')).toContain('thẻ BHYT');
    expect(INPATIENT_BRING.length).toBeGreaterThanOrEqual(3);
    expect(INPATIENT_DONT_BRING.length).toBeGreaterThanOrEqual(2);
    expect(GUIDE_FAQ.length).toBeGreaterThanOrEqual(3);
    expect(GUIDE_LIMITS.join(' ')).toContain('không tra cứu được mức hưởng');
    expect(GUIDE_LIMITS.join(' ')).toContain('không thay thế tư vấn y khoa');
  });

  it('9 pending field, id duy nhất, đủ nhãn + mô tả loại thông tin cần', () => {
    expect(PENDING_FIELDS).toHaveLength(9);
    const ids = PENDING_FIELDS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        'gio-lam-viec',
        'den-som',
        'gio-tham-benh',
        'so-khach-toi-da',
        'gio-yen-tinh',
        'tre-em-tham-benh',
        'sdt-tung-khoa',
        'dia-chi',
        'quy-trinh-rieng',
      ]),
    );
    for (const f of PENDING_FIELDS) {
      expect(f.label.length).toBeGreaterThan(0);
      expect(f.needed.length).toBeGreaterThan(0);
    }
    expect(pendingField('gio-tham-benh')?.label).toContain('Giờ thăm bệnh');
    expect(pendingField('khong-co')).toBeUndefined();
  });

  it('KHÔNG bịa số điện thoại / giờ / địa chỉ bệnh viện trong nội dung', () => {
    const text = JSON.stringify({
      BEFORE_VISIT_DOCS,
      BHYT_DOCS,
      BHYT_INVALID_CASES,
      BHYT_SPECIAL_CASES,
      BHYT_STEPS,
      GUIDE_FAQ,
      GUIDE_LIMITS,
      INPATIENT_BRING,
      INPATIENT_DONT_BRING,
      PENDING_FIELDS,
    });
    // SĐT VN: 0 + 9 chữ số (dính hoặc có dấu tách).
    expect(text).not.toMatch(/\b0\d[\s.-]?\d{3}[\s.-]?\d{4}\b/);
    // Giờ cụ thể HH:MM — không được xuất hiện (giờ thăm/giờ làm việc là pending).
    expect(text).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    // Không số hotline/tổng đài giả.
    expect(text).not.toMatch(/1900|1800/);
  });

  it('ghi ngày cập nhật + nguồn đã đối chiếu (BHXH NĐ 188/2025, Bạc Hà)', () => {
    expect(GUIDE_UPDATED).toBe('12/12/2026');
    const urls = GUIDE_SOURCES.map((s) => s.url);
    expect(urls).toContain(
      'https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-y-te.aspx?CateID=169&ItemID=26307',
    );
    expect(urls).toContain(
      'https://benhvienbacha.vn/kham-benh-bang-the-bao-hiem-y-te-nhu-the-nao/',
    );
    for (const s of GUIDE_SOURCES) expect(s.label.length).toBeGreaterThan(0);
  });
});
