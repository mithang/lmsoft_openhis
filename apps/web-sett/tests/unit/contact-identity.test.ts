import { describe, expect, it } from 'vitest';
import {
  contactIdentityFromEntry,
  contactIdentityFromRow,
  displayIdentityValue,
  formatAddress,
  formatBirthDate,
  hasCjk,
  hasContactIdentityData,
  hasContactInfoData,
  hasContactPersonData,
  newestEntryWithContactIdentity,
  type ContactIdentity,
} from '@/lib/contact-identity';
import { mergeVisitTimeline } from '@/lib/visit-timeline';

/**
 * Unit test logic thuần khối liên hệ & nhân thân #37 (lib/contact-identity.ts).
 * Không gọi Sett.API thật, không gọi BFF.
 *
 * Giá trị tiếng Trung + field null lấy đúng nghiên cứu #37 (probe live
 * OutPatientRegistrationQuery) và đối chiếu lại qua BFF 2026-12-12
 * (q=2410120860003, 1 dòng thật): sexValue "男", zjlxValue "身份证",
 * maritalStatusValue "不详", statusValue "正常挂号"; birth "2000-01-01",
 * nlshow "25 tuoi", province "Thanh pho Thuong Hai", county "Khu moi Pho
 * Dong", ADDRESS "Khu moi Pho Dong", zjh = idCardNo "142726200001010001",
 * sbbh "10000"; các field contPerName, contPerPhoneNum, contPerRel,
 * contPerRelValue, ContactNum, city, ybjsh null trên demo.
 */

// 1 dòng registration dạng demo (đủ key, đúng shape passthrough + giá trị thật đã đối chiếu qua BFF).
const DEMO_ROW = {
  mzh: '2410120860003',
  brxm: 'A Binh',
  sex: '1',
  sexValue: '男',
  birth: '2000-01-01',
  nlshow: '25 tuoi',
  province: 'Thanh pho Thuong Hai',
  city: null,
  county: 'Khu moi Pho Dong',
  ADDRESS: 'Khu moi Pho Dong',
  contPerName: null,
  contPerPhoneNum: null,
  contPerRel: null,
  contPerRelValue: null,
  zjlx: '01',
  zjlxValue: '身份证',
  zjh: '142726200001010001',
  maritalStatus: '9',
  maritalStatusValue: '不详',
  status: '1',
  statusValue: '正常挂号',
  ybjsh: null,
  sbbh: '10000',
};

const EMPTY_IDENTITY: ContactIdentity = {
  sex: null,
  sexValue: null,
  birth: null,
  nlshow: null,
  province: null,
  city: null,
  county: null,
  address: null,
  contPerName: null,
  contPerPhone: null,
  contPerRel: null,
  contPerRelValue: null,
  contactNum: null,
  zjlx: null,
  zjlxValue: null,
  zjh: null,
  maritalStatus: null,
  maritalStatusValue: null,
  status: null,
  statusValue: null,
  ybjsh: null,
  sbbh: null,
};

describe('contactIdentityFromRow', () => {
  it('trích đủ 22 field, key không phân biệt hoa/thường (ADDRESS, ContactNum)', () => {
    const ci = contactIdentityFromRow({
      ...DEMO_ROW,
      ContactNum: '0901234567',
      contPerPhoneNum: '0907654321',
      contPerRelValue: 'Vo',
    });
    expect(ci.sex).toBe('1');
    expect(ci.sexValue).toBe('男');
    expect(ci.birth).toBe('2000-01-01');
    expect(ci.nlshow).toBe('25 tuoi');
    expect(ci.province).toBe('Thanh pho Thuong Hai');
    expect(ci.city).toBeNull();
    expect(ci.county).toBe('Khu moi Pho Dong');
    expect(ci.address).toBe('Khu moi Pho Dong');
    expect(ci.contPerName).toBeNull();
    // SĐT người liên hệ đọc từ key thật contPerPhoneNum (không phải contPerPhone).
    expect(ci.contPerPhone).toBe('0907654321');
    expect(ci.contPerRel).toBeNull();
    expect(ci.contPerRelValue).toBe('Vo');
    expect(ci.contactNum).toBe('0901234567');
    expect(ci.zjlx).toBe('01');
    expect(ci.zjlxValue).toBe('身份证');
    expect(ci.zjh).toBe('142726200001010001');
    expect(ci.maritalStatus).toBe('9');
    expect(ci.maritalStatusValue).toBe('不详');
    expect(ci.status).toBe('1');
    expect(ci.statusValue).toBe('正常挂号');
    expect(ci.ybjsh).toBeNull();
    expect(ci.sbbh).toBe('10000');
  });
  it('dòng demo không có key ContactNum -> contactNum null (không bịa)', () => {
    expect(contactIdentityFromRow(DEMO_ROW).contactNum).toBeNull();
  });
  it('chuỗi rỗng / toàn khoảng trắng -> null; số -> chuỗi', () => {
    const ci = contactIdentityFromRow({ sex: ' ', nlshow: 25, zjh: '' });
    expect(ci.sex).toBeNull();
    expect(ci.nlshow).toBe('25');
    expect(ci.zjh).toBeNull();
  });
  it('không có idCardNo riêng — zjh là số giấy tờ duy nhất được giữ', () => {
    const ci = contactIdentityFromRow({ ...DEMO_ROW, idCardNo: '142726200001010001' });
    expect(ci.zjh).toBe('142726200001010001');
    expect(Object.keys(ci)).not.toContain('idCardNo');
  });
  it('contPerPhone fallback key cũ contPerPhone khi không có contPerPhoneNum', () => {
    const ci = contactIdentityFromRow({ contPerPhone: '0901112222' });
    expect(ci.contPerPhone).toBe('0901112222');
    expect(contactIdentityFromRow({}).contPerPhone).toBeNull();
  });
});

describe('hasCjk / displayIdentityValue', () => {
  it('nhận diện đúng chuỗi còn tiếng Trung', () => {
    expect(hasCjk('男')).toBe(true);
    expect(hasCjk('身份证')).toBe(true);
    expect(hasCjk('不详')).toBe(true);
    expect(hasCjk('正常挂号')).toBe(true);
    expect(hasCjk('普通门诊')).toBe(true);
    expect(hasCjk('Tu chi tra')).toBe(false);
    expect(hasCjk('Khoa Noi')).toBe(false);
    expect(hasCjk('')).toBe(false);
  });
  it('giá trị còn tiếng Trung hiện thô + "(chưa dịch)", không tự dịch', () => {
    expect(displayIdentityValue('男', '1')).toBe('男 (chưa dịch)');
    expect(displayIdentityValue('身份证', '01')).toBe('身份证 (chưa dịch)');
    expect(displayIdentityValue('不详', '9')).toBe('不详 (chưa dịch)');
    expect(displayIdentityValue('正常挂号', '1')).toBe('正常挂号 (chưa dịch)');
  });
  it('giá trị đã tiếng Việt/latin hiện nguyên, không gắn nhãn', () => {
    expect(displayIdentityValue('Tu chi tra', '0')).toBe('Tu chi tra');
    expect(displayIdentityValue('Nam', '1')).toBe('Nam');
  });
  it('không có giá trị thì hiện "Mã <code>"; cả hai trống thì "—"', () => {
    expect(displayIdentityValue(null, '12')).toBe('Mã 12');
    expect(displayIdentityValue(null, null)).toBe('—');
    expect(displayIdentityValue(null, '')).toBe('—');
  });
});

describe('formatBirthDate', () => {
  it('ngày YYYY-MM-DD -> DD/MM/YYYY; có giờ thì chỉ lấy phần ngày', () => {
    expect(formatBirthDate('1999-06-15')).toBe('15/06/1999');
    expect(formatBirthDate('1999-06-15 00:00:00')).toBe('15/06/1999');
  });
  it('null/rỗng -> "—"; chuỗi không đúng dạng ngày thì giữ thô', () => {
    expect(formatBirthDate(null)).toBe('—');
    expect(formatBirthDate('')).toBe('—');
    expect(formatBirthDate('15/06/1999')).toBe('15/06/1999');
  });
});

describe('formatAddress', () => {
  it('ghép các phần còn lại bằng ", ", bỏ phần null (city null trên demo); phần trùng giữ nguyên như API trả', () => {
    expect(formatAddress(contactIdentityFromRow(DEMO_ROW))).toBe(
      'Thanh pho Thuong Hai, Khu moi Pho Dong, Khu moi Pho Dong',
    );
    expect(formatAddress({ ...EMPTY_IDENTITY, province: 'Tỉnh A', address: 'Số 1 đường C' })).toBe(
      'Tỉnh A, Số 1 đường C',
    );
  });
  it('tất cả trống -> null (hiển thị "—")', () => {
    expect(formatAddress(EMPTY_IDENTITY)).toBeNull();
  });
});

describe('hasContactIdentityData / hasContactInfoData / hasContactPersonData', () => {
  it('dòng demo: có dữ liệu định danh + địa chỉ/BHYT, nhưng nhóm người liên hệ trống hoàn toàn', () => {
    const ci = contactIdentityFromRow(DEMO_ROW);
    expect(hasContactIdentityData(ci)).toBe(true);
    expect(hasContactInfoData(ci)).toBe(true);
    expect(hasContactPersonData(ci)).toBe(false);
  });
  it('tất cả null -> cả ba đều false (khối hiện trạng thái trống thật)', () => {
    expect(hasContactIdentityData(EMPTY_IDENTITY)).toBe(false);
    expect(hasContactInfoData(EMPTY_IDENTITY)).toBe(false);
    expect(hasContactPersonData(EMPTY_IDENTITY)).toBe(false);
  });
  it('chỉ cần 1 field người liên hệ có giá trị thì nhóm người liên hệ không còn trống', () => {
    expect(hasContactPersonData({ ...EMPTY_IDENTITY, contPerName: 'Nguyễn Văn B' })).toBe(true);
    expect(hasContactPersonData({ ...EMPTY_IDENTITY, contPerPhone: '0901234567' })).toBe(true);
    expect(hasContactPersonData({ ...EMPTY_IDENTITY, contPerRelValue: 'Vo' })).toBe(true);
    expect(hasContactPersonData({ ...EMPTY_IDENTITY, contactNum: '0901234567' })).toBe(true);
    // Địa chỉ/BHYT có giá trị thì nhóm liên hệ chung không trống, nhưng nhóm
    // người liên hệ vẫn trống (ghi chú trống thật vẫn hiện cho nhóm này).
    expect(hasContactInfoData({ ...EMPTY_IDENTITY, address: 'Số 1 đường C' })).toBe(true);
    expect(hasContactPersonData({ ...EMPTY_IDENTITY, address: 'Số 1 đường C' })).toBe(false);
    expect(hasContactInfoData({ ...EMPTY_IDENTITY, ybjsh: 'YB123' })).toBe(true);
  });
});

describe('contactIdentityFromEntry / newestEntryWithContactIdentity (#6)', () => {
  const regRecords = [
    { mzh: '2410221740001', kh: '10000', xm: 'A Binh', blh: '11000', ghf: 0, zlf: 5, ghrq: '2024-10-22 17:33:16', brxz: '0', mjzbz: '12', ghzt: '1' },
    { mzh: '2410120860003', kh: '10000', xm: 'A Binh', blh: '11000', ghf: 0, zlf: 15, ghrq: '2024-10-12 17:08:11', brxz: '0', mjzbz: '1', ghzt: '1' },
  ];
  const registrations = [
    {
      ksmc: 'Khoa Noi',
      ghsj: '2024-10-12 17:08:11',
      mjzbz: '1',
      mjzbzValue: '普通门诊',
      brxzmc: 'Tu chi tra',
      queno: 3,
      ...DEMO_ROW,
    },
  ];

  it('fromEntry lấy đúng field #37 từ lần khám đã gộp', () => {
    const timeline = mergeVisitTimeline(regRecords, registrations);
    const last = timeline.find((e) => e.mzh === '2410120860003')!;
    const ci = contactIdentityFromEntry(last);
    expect(ci.sexValue).toBe('男');
    expect(ci.zjlxValue).toBe('身份证');
    expect(ci.statusValue).toBe('正常挂号');
    expect(ci.birth).toBe('2000-01-01');
    expect(ci.nlshow).toBe('25 tuoi');
    expect(ci.address).toBe('Khu moi Pho Dong');
    expect(ci.sbbh).toBe('10000');
    expect(ci.contactNum).toBeNull();
    expect(hasContactPersonData(ci)).toBe(false);
  });
  it('lần khám không có dòng registration thì field #37 null hết', () => {
    const timeline = mergeVisitTimeline(regRecords, registrations);
    const first = timeline.find((e) => e.mzh === '2410221740001')!;
    const ci = contactIdentityFromEntry(first);
    expect(ci).toEqual(EMPTY_IDENTITY);
    expect(hasContactIdentityData(ci)).toBe(false);
  });
  it('newestEntryWithContactIdentity: lần mới nhất có dữ liệu là 12/10 (lần duy nhất có registration)', () => {
    const timeline = mergeVisitTimeline(regRecords, registrations);
    const picked = newestEntryWithContactIdentity(timeline);
    expect(picked?.mzh).toBe('2410120860003');
  });
  it('không lần nào có dữ liệu #37 -> null (giao diện fallback lần mới nhất)', () => {
    const timeline = mergeVisitTimeline(regRecords, []);
    expect(newestEntryWithContactIdentity(timeline)).toBeNull();
    expect(newestEntryWithContactIdentity([])).toBeNull();
  });
});
