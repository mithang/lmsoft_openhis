import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dynamicColumnKeys, isDeniedDynamicColumn, stripDeniedDynamicColumns } from '@/lib/dynamic-columns';
import { bookRecordsToSection, genericRowsToSection } from '@/lib/csv-export';
import { contactIdentityFromRow } from '@/lib/contact-identity';

/**
 * dot-1386 (xếp chồng dot-1378): rà điểm dynamic-table/CSV/export/print còn
 * lại toàn web-sett. Điểm lộ thật: CSV PatientLookup xuất generic cả section
 * registration — bảng trên màn hình chỉ hiện cột tường minh nhưng CSV hợp
 * mọi key của row passthrough proc đăng ký, nên alias của nhóm đã cấm vẫn
 * lọt (idCardNo trùng zjh, contPerPhoneNum/ContactNum/phone, ADDRESS +
 * province/city/county, ybjsh/sbbh số BHYT, zjlx/maritalStatus/người liên
 * hệ) + PayLsh trong payload Order_GetList/orders. Denylist bổ sung alias
 * nhất quán; consumer tường minh (khối danh tính đọc row registration gốc,
 * cột phone/ghnm parity, BookId CSV lịch hẹn) không đi qua denylist nên
 * giữ nguyên. Không cấm kh/zyh/mzh/sqdh/birth — khóa nghiệp vụ hiển thị có
 * chủ đích.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// Row registration đúng hình proc trả (fixture visit-timeline/contact-identity)
// + idCardNo/ContactNum/phone mà contact-identity ghi nhận có trong response.
const REG_ROW = {
  mzh: '2410120860003',
  blh: '11000',
  brxm: 'A Binh',
  kh: '10000',
  ksmc: 'Khoa Noi',
  ysxm: 'BS A',
  ghsj: '2024-10-12 17:08:11',
  queno: 3,
  sex: '1',
  birth: '2000-01-01',
  province: 'Tinh X',
  city: 'Thanh pho Y',
  county: 'Huyen Z',
  ADDRESS: 'So 1 Duong W',
  contPerName: 'Nguoi Than',
  contPerPhoneNum: '0907654321',
  contPerRel: '1',
  contPerRelValue: 'Vo',
  ContactNum: '0901234567',
  phone: '0909999999',
  zjlx: '01',
  zjlxValue: 'CCCD',
  zjh: '001200000001',
  idCardNo: '001200000001',
  maritalStatus: '2',
  maritalStatusValue: 'Da ket hon',
  ybjsh: 'YB-SECRET',
  sbbh: 'SB-SECRET',
};

const LEAKED_VALUES = [
  '001200000001',
  '0907654321',
  '0901234567',
  '0909999999',
  'So 1 Duong W',
  'Tinh X',
  'Thanh pho Y',
  'Huyen Z',
  'Nguoi Than',
  'YB-SECRET',
  'SB-SECRET',
  'Da ket hon',
];

describe('dot-1386 Sett dynamic/CSV alias nhạy cảm còn lại', () => {
  it('CSV generic section registration không xuất alias giấy tờ/SĐT/địa chỉ/BHYT, giữ khóa nghiệp vụ', () => {
    const section = genericRowsToSection('Đăng ký chờ khám', [REG_ROW]);
    const csv = JSON.stringify(section);
    for (const leaked of LEAKED_VALUES) {
      expect(csv, leaked).not.toContain(leaked);
    }
    // Khóa nghiệp vụ hiển thị có chủ đích + cột bảng tường minh vẫn xuất.
    expect(csv).toContain('2410120860003');
    expect(csv).toContain('10000');
    expect(csv).toContain('A Binh');
    expect(dynamicColumnKeys([REG_ROW])).toEqual([
      'mzh', 'blh', 'brxm', 'kh', 'ksmc', 'ysxm', 'ghsj', 'queno', 'sex', 'birth',
    ]);
  });

  it('alias cấm không phân biệt hoa/thường; kh/zyh/mzh/sqdh/birth không bị cấm', () => {
    for (const k of [
      'IdCardNo', 'PHONE', 'ContPerPhone', 'ContPerPhoneNum', 'ContactNum',
      'ContPerName', 'ContPerRel', 'ContPerRelValue', 'Address', 'ADDRESS',
      'Province', 'City', 'County', 'Ybjsh', 'SBBH', 'Zjlx', 'ZjlxValue',
      'MaritalStatus', 'MaritalStatusValue', 'PayLsh',
    ]) {
      expect(isDeniedDynamicColumn(k), k).toBe(true);
    }
    for (const k of ['kh', 'zyh', 'mzh', 'sqdh', 'birth', 'blh', 'OrderNo', 'ghnm', 'BookId', 'jsnm']) {
      expect(isDeniedDynamicColumn(k), k).toBe(false);
    }
  });

  it('strip payload đệ quy bỏ alias + PayLsh, giữ nghiệp vụ, không mutate', () => {
    const input = {
      rows: [{ OrderNo: 'DD1', PayLsh: 'PAY-SECRET', PayWay: 'TM', nested: { idCardNo: '001', sqdh: 'SQ1' } }],
    };
    const out = stripDeniedDynamicColumns(input);
    expect(out).toEqual({ rows: [{ OrderNo: 'DD1', PayWay: 'TM', nested: { sqdh: 'SQ1' } }] });
    expect(input.rows[0].PayLsh).toBe('PAY-SECRET');
  });

  it('consumer tường minh giữ nguyên: khối danh tính, cột parity phone/ghnm, CSV BookId, cột kh PatientLookup', () => {
    // Khối danh tính đọc row registration gốc (payload không strip) — vẫn đủ.
    const ci = contactIdentityFromRow(REG_ROW);
    expect(ci.zjh).toBe('001200000001');
    expect(ci.contPerPhone).toBe('0907654321');
    expect(ci.contactNum).toBe('0901234567');
    expect(ci.address).toBe('So 1 Duong W');
    expect(ci.sbbh).toBe('SB-SECRET');
    expect(ci.birth).toBe('2000-01-01');

    // Cột khai báo tường minh parity không qua denylist.
    const dangKy = read('src/app/dang-ky-ngoai-tru/page.tsx');
    expect(dangKy).toContain("{ key: 'phone', label: 'Điện thoại' }");
    expect(dangKy).toContain("{ key: 'ghnm', label: 'Mã đăng ký' }");

    // Cột kh tường minh reg-record/nội trú PatientLookup giữ nguyên.
    const lookup = read('src/components/PatientLookup.tsx');
    expect(lookup.match(/\{ key: 'kh', header: 'Số thẻ'/g)).toHaveLength(2);

    // CSV lịch hẹn tường minh: BookId là mã hẹn hiển thị trên trang, giữ.
    const book = bookRecordsToSection([
      { OutDate: '2026-12-21', yyzt: '1', ks: 'Khoa Noi', ys: 'BS A', QueueNo: 5, RegFee: 100, PayFee: 100, mzh: 'MZ1', BookId: 'BOOK1' },
    ]);
    expect(JSON.stringify(book)).toContain('BOOK1');
    expect(JSON.stringify(book)).toContain('MZ1');
  });
});
