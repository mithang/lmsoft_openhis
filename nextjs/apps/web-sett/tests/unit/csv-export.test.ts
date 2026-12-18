import { describe, expect, it } from 'vitest';
import {
  CSV_BUTTON_LABEL,
  CSV_EMPTY_NOTE,
  CSV_WARNING,
  buildCsvDocument,
  csvFileName,
  downloadCsv,
  escapeCsvCell,
  genericRowsToSection,
  opsDashboardToSections,
  queueRowsToSection,
  shouldEnableCsvExport,
  visitTimelineToSection,
} from '@/lib/csv-export';

/**
 * Tính năng #28 (dot-19) — xuất CSV từ dữ liệu đang hiển thị.
 * Quy tắc: chỉ xuất dòng đang hiển thị; tiêu đề ghi ngày giờ xuất + nguồn
 * trang; chống công thức ẩn (ô bắt đầu = + - @ được thêm tiền tố '); file
 * mở được bằng Excel (BOM UTF-8); tên file gồm tên trang + ngày giờ xuất.
 */
describe('csv-export.ts — xuất CSV (tính năng #28)', () => {
  it('escape ô bắt đầu bằng = + - @ (kể cả sau khoảng trắng) bằng tiền tố đơn', () => {
    expect(escapeCsvCell('=2+5')).toBe("'=2+5");
    expect(escapeCsvCell('+cmd')).toBe("'+cmd");
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
    expect(escapeCsvCell('@cmd')).toBe("'@cmd");
    expect(escapeCsvCell(' =HYPERLINK("x")')).toBe(`"' =HYPERLINK(""x"")"`);
    expect(escapeCsvCell('\t=cmd')).toBe("'\t=cmd");
  });

  it('escape ô bình thường không thêm tiền tố; số giữ dạng số; null thành ô trống', () => {
    expect(escapeCsvCell('A Binh')).toBe('A Binh');
    expect(escapeCsvCell('Khoa Noi')).toBe('Khoa Noi');
    expect(escapeCsvCell(3)).toBe('3');
    expect(escapeCsvCell(0)).toBe('0');
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
    expect(escapeCsvCell(true)).toBe('Có');
    expect(escapeCsvCell(false)).toBe('Không');
  });

  it('ô chứa dấu phẩy / ngoặc kép / xuống dòng được bọc ngoặc kép theo RFC 4180', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('a"b')).toBe('"a""b"');
    expect(escapeCsvCell('dòng 1\ndòng 2')).toBe('"dòng 1\ndòng 2"');
    // Ô vừa là công thức vừa chứa dấu phẩy: tiền tố ' nằm trong ngoặc kép.
    expect(escapeCsvCell('=cmd,a')).toBe("\"'=cmd,a\"");
  });

  it('buildCsvDocument: BOM + tiêu đề nguồn/ngày giờ + đúng dòng đang hiển thị, theo thứ tự', () => {
    const at = new Date('2026-12-12T09:42:00+07:00');
    const csv = buildCsvDocument({
      source: 'Bảng hàng đợi khám ngoại trú (/hang-doi-kham)',
      exportedAt: at,
      sections: [
        {
          title: 'Bảng hàng đợi khám ngoại trú',
          headers: ['Số thứ tự', 'Họ tên', 'Số khám'],
          rows: [
            [3, 'A Binh', '2410120860003'],
            [4, 'Người Khác', '2410120860004'],
          ],
        },
      ],
    });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('# Xuất từ: Bảng hàng đợi khám ngoại trú (/hang-doi-kham)');
    expect(csv).toContain('# Ngày giờ xuất: 09:42:00 12/12/2026 (giờ Việt Nam)');
    expect(csv).toContain('# Chỉ gồm các dòng đang hiển thị trên trang lúc xuất');
    expect(csv).toContain('# Bảng hàng đợi khám ngoại trú');
    expect(csv).toContain('Số thứ tự,Họ tên,Số khám');
    expect(csv).toContain('3,A Binh,2410120860003');
    expect(csv).toContain('4,Người Khác,2410120860004');
    // Dòng hiển thị thứ 2 đứng sau dòng thứ nhất (đúng thứ tự hiển thị).
    expect(csv.indexOf('3,A Binh')).toBeLessThan(csv.indexOf('4,Người Khác'));
  });

  it('buildCsvDocument: khối 0 dòng bị bỏ qua, không xuất khối rỗng', () => {
    const csv = buildCsvDocument({
      source: 'Bảng điều khiển vận hành (/dashboard-van-hanh)',
      sections: [
        { title: 'Ngoại trú — đang chờ khám', headers: ['Họ tên'], rows: [] },
        { title: 'Nội trú', headers: ['Họ tên', 'Số nhập viện'], rows: [['A Binh', '01000']] },
      ],
    });
    expect(csv).not.toContain('# Ngoại trú — đang chờ khám');
    expect(csv).toContain('# Nội trú');
    expect(csv).toContain('A Binh,01000');
  });

  it('csvFileName gồm tên trang + ngày giờ xuất (giờ Việt Nam)', () => {
    const name = csvFileName('hang-doi-kham', new Date('2026-12-12T09:42:00+07:00'));
    expect(name).toBe('hang-doi-kham_2026-12-12_0942.csv');
    expect(csvFileName('dashboard-van-hanh', new Date('2026-12-12T23:05:00+07:00'))).toBe(
      'dashboard-van-hanh_2026-12-12_2305.csv',
    );
  });

  it('nút xuất chỉ bật khi có dòng đang hiển thị, không loading, không lỗi', () => {
    expect(shouldEnableCsvExport({ hasData: true, loading: false, error: false })).toBe(true);
    expect(shouldEnableCsvExport({ hasData: false, loading: false, error: false })).toBe(false);
    expect(shouldEnableCsvExport({ hasData: true, loading: true, error: false })).toBe(false);
    expect(shouldEnableCsvExport({ hasData: true, loading: false, error: true })).toBe(false);
  });

  it('cảnh báo riêng tư + ghi chú rỗng + nhãn nút đúng câu chữ', () => {
    expect(CSV_BUTTON_LABEL).toBe('Xuất CSV');
    expect(CSV_WARNING).toContain('Tập tin CSV chứa tên bệnh nhân');
    expect(CSV_WARNING).toContain('không gửi qua kênh không an toàn');
    expect(CSV_WARNING).toContain('không có nhật ký xuất phía máy chủ');
    expect(CSV_EMPTY_NOTE).toContain('chỉ xuất các dòng đang hiển thị');
  });

  it('downloadCsv trả false khi không có document (môi trường node), không ném lỗi', () => {
    expect(downloadCsv('x.csv', 'a,b')).toBe(false);
  });

  it('queueRowsToSection: đúng dòng thật demo — queno 3, A Binh, mzh 2410120860003, Khoa Noi', () => {
    const section = queueRowsToSection([
      {
        mzh: '2410120860003',
        brxm: 'A Binh',
        ksmc: 'Khoa Noi',
        ysxm: null,
        ghsj: '2024-10-12 17:08:11',
        mjzbzValue: '普通门诊',
        brxzmc: 'Tu chi tra',
        queno: 3,
      },
    ]);
    expect(section.headers).toEqual([
      'Số thứ tự',
      'Họ tên',
      'Số khám bệnh',
      'Số bệnh án',
      'Khoa',
      'Bác sĩ',
      'Giờ đăng ký',
      'Loại khám',
      'Đối tượng',
    ]);
    expect(section.rows).toEqual([
      [3, 'A Binh', '2410120860003', '', 'Khoa Noi', '', '2024-10-12 17:08:11', '普通门诊', 'Tu chi tra'],
    ]);
  });

  it('opsDashboardToSections: 2 khối — 1 ca chờ khám + 1 BN nội trú zyh 01000 đã xuất viện', () => {
    const sections = opsDashboardToSections(
      [{ mzh: '2410120860003', brxm: 'A Binh', ksmc: 'Khoa Noi', ysxm: null, ghsj: '2024-10-12 17:08:11', queno: 3 }],
      [{ zyh: '01000', xm: 'A Binh', bqmc: 'Khu 1 Khoa Noi', cw: null, ryrq: '2024-10-16', cyrq: '2024-10-24', zyts: 8, zybz: '3' }],
    );
    expect(sections).toHaveLength(2);
    expect(sections[0].rows).toEqual([
      ['A Binh', '2410120860003', 'Khoa Noi', '', 3, '2024-10-12 17:08:11', ''],
    ]);
    expect(sections[1].rows).toEqual([
      ['A Binh', '01000', 'Khu 1 Khoa Noi', '', '2024-10-16', '2024-10-24', 8, 'Đã xuất viện (mã 3)'],
    ]);
  });

  it('visitTimelineToSection: 4 lần khám, tổng phí từng lần 5/15/15/15 — cộng lại 50', () => {
    const section = visitTimelineToSection([
      { mzh: '2410221740001', kh: '10000', name: 'A Binh', blh: null, visitDate: '2024-10-22 17:33:16', ksmc: 'Khoa Noi', ysxm: null, queno: 3, ghf: 0, zlf: 5, brxz: null, brxzmc: 'Tu chi tra', mjzbz: null, mjzbzValue: null, ghzt: null, sex: null, sexValue: null, birth: null, nlshow: null, province: null, city: null, county: null, address: null, contPerName: null, contPerPhone: null, contPerRel: null, contactNum: null, contPerRelValue: null, zjlx: null, zjlxValue: null, zjh: null, maritalStatus: null, maritalStatusValue: null, status: null, statusValue: null, ybjsh: null, sbbh: null, sources: ['reg-record'] },
      { mzh: '2410221740002', kh: '10000', name: 'A Binh', blh: null, visitDate: '2024-10-23 09:00:00', ksmc: 'Khoa Noi', ysxm: null, queno: null, ghf: 0, zlf: 15, brxz: null, brxzmc: 'Tu chi tra', mjzbz: null, mjzbzValue: null, ghzt: null, sex: null, sexValue: null, birth: null, nlshow: null, province: null, city: null, county: null, address: null, contPerName: null, contPerPhone: null, contPerRel: null, contactNum: null, contPerRelValue: null, zjlx: null, zjlxValue: null, zjh: null, maritalStatus: null, maritalStatusValue: null, status: null, statusValue: null, ybjsh: null, sbbh: null, sources: ['reg-record'] },
      { mzh: '2410221740003', kh: '10000', name: 'A Binh', blh: null, visitDate: '2024-10-24 09:00:00', ksmc: 'Khoa Noi', ysxm: null, queno: null, ghf: 0, zlf: 15, brxz: null, brxzmc: 'Tu chi tra', mjzbz: null, mjzbzValue: null, ghzt: null, sex: null, sexValue: null, birth: null, nlshow: null, province: null, city: null, county: null, address: null, contPerName: null, contPerPhone: null, contPerRel: null, contactNum: null, contPerRelValue: null, zjlx: null, zjlxValue: null, zjh: null, maritalStatus: null, maritalStatusValue: null, status: null, statusValue: null, ybjsh: null, sbbh: null, sources: ['reg-record'] },
      { mzh: '2410221740004', kh: '10000', name: 'A Binh', blh: null, visitDate: '2024-10-25 09:00:00', ksmc: 'Khoa Noi', ysxm: null, queno: null, ghf: 0, zlf: 15, brxz: null, brxzmc: 'Tu chi tra', mjzbz: null, mjzbzValue: null, ghzt: null, sex: null, sexValue: null, birth: null, nlshow: null, province: null, city: null, county: null, address: null, contPerName: null, contPerPhone: null, contPerRel: null, contactNum: null, contPerRelValue: null, zjlx: null, zjlxValue: null, zjh: null, maritalStatus: null, maritalStatusValue: null, status: null, statusValue: null, ybjsh: null, sbbh: null, sources: ['reg-record'] },
    ]);
    expect(section.rows).toHaveLength(4);
    // Cột "Tổng phí VND" là cột thứ 10 (index 9).
    const totals = section.rows.map((r) => r[9]);
    expect(totals).toEqual([5, 15, 15, 15]);
    expect((totals as number[]).reduce((a, b) => a + b, 0)).toBe(50);
    expect(section.rows[0][1]).toBe('A Binh');
    expect(section.rows[0][2]).toBe('2410221740001');
  });

  it('genericRowsToSection: cột = hợp các key Sett.API trả về, null thành ô trống', () => {
    const section = genericRowsToSection('Đăng ký chờ khám', [
      { mzh: '2410120860003', brxm: 'A Binh', queno: 3 },
      { mzh: '2410120860004', brxm: 'Người Khác', queno: null, ksmc: 'Khoa Noi' },
    ]);
    expect(section.headers).toEqual(['Số khám bệnh', 'Họ tên', 'Số thứ tự', 'Khoa']);
    expect(section.rows).toEqual([
      ['2410120860003', 'A Binh', 3, ''],
      ['2410120860004', 'Người Khác', '', 'Khoa Noi'],
    ]);
  });

  it('genericRowsToSection: không xuất cột cấm pwd/token/secret (dot-190)', () => {
    const section = genericRowsToSection('X', [
      { mzh: '1', UserPwd: 'x', accessToken: 'y', AppSecret: 'z', password: 'p' },
    ]);
    expect(section.headers).toEqual(['Số khám bệnh']);
    expect(section.rows).toEqual([['1']]);
  });
});
