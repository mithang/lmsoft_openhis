import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-1521: residual nhan sau dot-1484/1504 (chi sua trang-dau) — nhan
// ky nhan + lich su benh nhan theo dung view goc tung module.
// RecordManage/Views/Record/Receive.cshtml: grid PatList :426 zyh
//   "So noi tru", :427 xm "Ho ten" (giu), :428 DeptName "Khoa xuat
//   vien", :447 cyzdmc "Chan doan xuat vien"; o tim txt_keyword :104
//   placeholder "Ten benh nhan/So noi tru", gui keyword :318.
// ReportManage/Views/PatientHistory/Index.cshtml: :19 jkkh "So the",
//   :23 txt_keyword "So noi tru/Ho ten", grid1 :94 BAH "So benh an",
//   :95 ZYH "So noi tru", :113 CYKB "Khoa xuat vien"; XM "Ho ten" :35
//   (giu). Chi doi nhan hien thi: key/name/endpoint/thu tu cot giu.
// Khong nới: RecordStu/bah cua luoi ky nhan khong co trong colModel
// PatList goc, MZZD/Id cua lich su khong co trong grid1 goc — giu
// nguyen nhan hien tai, khong suy tu module khac. (Sua dot-1554:
// bah bo vi GetPagintionList khong select bah, cot goc
// zybz/sex/cqrq/zdmc them dung colModel, RecordStu thanh "Trang
// thai benh an"; type=2 co dinh + kssj/jssj mac dinh goc.)
// (Sua dot-1532:
// tra-cuu-xuat-vien DeptName "Khoa"/cyzdmc "Chan doan ra vien" KHONG
// theo OutHosPatQuery — view do khong co 2 cot nay; dot-1532 doi cot
// sex/bqmc/BedCode dung goc + nhan cyzdmc theo Receive:447.)
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const nhanHoSo = read('src/app/nhan-ho-so/page.tsx');
const lichSu = read('src/app/bao-cao/lich-su-benh-nhan/page.tsx');
const traCuu = read('src/app/trang-dau-benh-an/tra-cuu-xuat-vien/page.tsx');

const colsOf = (page: string) =>
  [...page.matchAll(/\{"key": "([^"]+)", "label": "([^"]+)"\}/g)]
    .map((m) => [m[1], m[2]]);

describe('dot-1521 MRMS nhan ky nhan theo Receive.cshtml', () => {
  it('cot PatList dung goc, thu tu cot + cot khong co trong goc giu nguyen', () => {
    expect(colsOf(nhanHoSo)).toEqual([
      ['zybz', 'Trạng thái'],
      ['zyh', 'Số nội trú'],
      ['xm', 'Họ tên'],
      ['DeptName', 'Khoa xuất viện'],
      ['sex', 'Giới tính'],
      ['cqrq', 'Thời gian xuất viện'],
      ['zdmc', 'Chẩn đoán nhập viện'],
      ['cyzdmc', 'Chẩn đoán xuất viện'],
      ['RecordStu', 'Trạng thái bệnh án'],
    ]);
    expect(nhanHoSo).toContain('endpoint="/api/Record/PatList"');
  });

  it('filter keyword/zyh dung placeholder goc, filter khac giu nguyen', () => {
    expect(nhanHoSo).toContain('{"name": "keyword", "label": "Tên bệnh nhân/Số nội trú"}');
    expect(nhanHoSo).toContain('{"name": "zyh", "label": "Số nội trú"}');
    expect(nhanHoSo).not.toContain('{"name": "type", "label": "Loại truy vấn"}');
    expect(nhanHoSo).toContain("initialParams={{ type: '2' }}");
    expect(nhanHoSo).toContain('{"name": "blzt", "label": "Trạng thái bệnh án"');
    for (const old of ['Số nhập viện', '"Khoa"', 'Chẩn đoán ra viện', '"Từ khóa"']) {
      expect(nhanHoSo).not.toContain(old);
    }
  });
});

describe('dot-1521 MRMS nhan lich su benh nhan theo PatientHistory/Index.cshtml', () => {
  it('cot grid1 dung goc, thu tu cot + cot khong co trong goc giu nguyen', () => {
    expect(colsOf(lichSu)).toEqual([
      ['BAH', 'Số bệnh án'],
      ['ZYH', 'Số nội trú'],
      ['XM', 'Họ tên'],
      ['CYKB', 'Khoa xuất viện'],
      ['MZZD', 'Chẩn đoán'],
      ['Id', 'Mã hồ sơ'],
    ]);
    expect(lichSu).toContain('endpoint="/api/PatientHistory/GetPagintionHospitalList"');
  });

  it('filter jkkh/keyword dung formTitle goc', () => {
    expect(lichSu).toContain('{"name": "jkkh", "label": "Số thẻ"}');
    expect(lichSu).toContain('{"name": "keyword", "label": "Số nội trú/Họ tên"}');
    for (const old of ['Số lưu trữ', 'Số nhập viện', 'Khoa ra', 'Số thẻ sức khỏe', '"Từ khóa"']) {
      expect(lichSu).not.toContain(old);
    }
  });

  it('tra-cuu-xuat-vien khong con DeptName/nhan ra vien (dot-1532)', () => {
    expect(traCuu).not.toContain('DeptName');
    expect(traCuu).toContain('{"key": "cyzdmc", "label": "Chẩn đoán xuất viện"}');
  });
});
