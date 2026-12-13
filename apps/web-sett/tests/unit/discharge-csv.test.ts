import { describe, expect, it } from 'vitest';
import { buildCsvDocument, csvFileName, csvLine, dischargeEntriesToSection } from '@/lib/csv-export';
import { toDischargeEntry } from '@/lib/discharge-list';
import type { Row } from '@/lib/patient-lookup';

/**
 * Unit dot-48 — CSV danh sách ra viện #55 (mở rộng #28 sang #45).
 * Fixture = dòng thật đã probe live 2026-12-12 ~17:26 ICT (dot-41):
 * zyh 01000, xm 阿炳, ryrq "2024-10-16 16:28:56", cyrq "2024-10-24 00:00:00"
 * (Sett.API trả ngày ra viện KÈM giờ 00:00:00 — trang hiển thị đúng
 * "00:00:00 24/10/2024", không phải lỗi định dạng, như dot-41/dot-44),
 * zyts 8, bqmc "Khu 1 Khoa Noi", cw "01", zybz "3", brxzmc "Tu chi tra".
 * Ngày vào/ra trong CSV dùng formatDischargeDate — đúng chuỗi đang hiển thị
 * trên trang ("16:28:56 16/10/2024" / "24/10/2024", không sinh giờ giả).
 */
const REAL_ROW: Row = {
  zyh: '01000',
  xm: '阿炳',
  kh: '10000',
  bqmc: 'Khu 1 Khoa Noi',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
  zyts: 8,
  zybz: '3',
  brxzmc: 'Tu chi tra',
  nl: '25岁',
};

describe('dischargeEntriesToSection — CSV danh sách ra viện #55', () => {
  it('đúng 1 dòng thật: tiêu đề cột + giá trị hiển thị trên trang', () => {
    const section = dischargeEntriesToSection([toDischargeEntry(REAL_ROW)]);
    expect(section.title).toBe('Danh sách ra viện');
    expect(section.headers).toEqual([
      'Họ tên',
      'Số nội trú (zyh)',
      'Ngày nhập viện',
      'Ngày ra viện',
      'Số ngày nằm',
      'Khu',
      'Giường',
      'Đối tượng',
    ]);
    expect(section.rows).toEqual([
      ['阿炳', '01000', '16:28:56 16/10/2024', '00:00:00 24/10/2024', 8, 'Khu 1 Khoa Noi', '01', 'Tu chi tra'],
    ]);
  });

  it('dòng CSV đã escape: tên bắt đầu bằng "=" được thêm tiền tố \', tên có dấu phẩy được bọc ngoặc kép', () => {
    const evil = toDischargeEntry({ ...REAL_ROW, xm: '=HACK("x")' });
    const line = csvLine(dischargeEntriesToSection([evil]).rows[0]);
    expect(line).toContain("'=HACK(");
    const comma = toDischargeEntry({ ...REAL_ROW, xm: 'Nguyễn, Văn A' });
    expect(csvLine(dischargeEntriesToSection([comma]).rows[0])).toContain('"Nguyễn, Văn A"');
  });

  it('danh sách rỗng: khối bị bỏ qua, tài liệu chỉ còn 3 dòng tiêu đề nguồn/ngày giờ', () => {
    const doc = buildCsvDocument({
      source: 'Danh sách ra viện (/danh-sach-ra-vien) — Viet HIS Sett',
      exportedAt: new Date('2026-12-12T14:00:00+07:00'),
      sections: [dischargeEntriesToSection([])],
    });
    expect(doc).toContain('# Xuất từ: Danh sách ra viện (/danh-sach-ra-vien) — Viet HIS Sett');
    expect(doc).toContain('# Ngày giờ xuất: 14:00:00 12/12/2026 (giờ Việt Nam)');
    expect(doc).not.toContain('# Danh sách ra viện\n');
    expect(doc).not.toContain('Họ tên,Số nội trú (zyh)');
  });

  it('tài liệu 1 dòng thật: BOM + tiêu đề nguồn + tiêu đề cột + dòng dữ liệu', () => {
    const doc = buildCsvDocument({
      source: 'Danh sách ra viện (/danh-sach-ra-vien) — Viet HIS Sett',
      exportedAt: new Date('2026-12-12T14:00:00+07:00'),
      sections: [dischargeEntriesToSection([toDischargeEntry(REAL_ROW)])],
    });
    expect(doc.charCodeAt(0)).toBe(0xfeff);
    expect(doc).toContain('# Danh sách ra viện');
    expect(doc).toContain('Họ tên,Số nội trú (zyh),Ngày nhập viện,Ngày ra viện,Số ngày nằm,Khu,Giường,Đối tượng');
    expect(doc).toContain('阿炳,01000,16:28:56 16/10/2024,00:00:00 24/10/2024,8,Khu 1 Khoa Noi,01,Tu chi tra');
  });

  it('tên file gợi ý đúng slug + ngày giờ Việt Nam', () => {
    expect(csvFileName('danh-sach-ra-vien', new Date('2026-12-12T14:05:00+07:00'))).toBe(
      'danh-sach-ra-vien_2026-12-12_1405.csv',
    );
  });
});
