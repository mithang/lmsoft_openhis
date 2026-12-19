import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-1504: nhan trang con trang-dau dung goc .NET MRHomePage/Views/MainRecord.
// MainDiag.cshtml:204-207 BAH "So benh an"/ZYH "So noi tru"/
//   JBMC "Chan doan xuat vien"/JBDM "Ma benh" (form :19 cung JBMC).
// MainOplist.cshtml:39-45 BAH/ZYH nhu tren, SSJCZBM "Phau thuat va
//   Ma thu thuat":41, SSJCZMC "Ten phau thuat va thu thuat":45;
//   MainOpEdit.cshtml:49 "Ngay phau thuat va thu thuat".
// MainPatInfo.cshtml:50 XM value "Ho ten" (giu, khong doi Ten benh nhan
//   cua luoi), :56 BAH "So trang dau" (PATID moi la "So benh an":72),
//   :76 ZYCS "So lan noi tru", :119 SFZH "So CMND/CCCD",
//   :277 MZZD "Chan doan ngoai tru (cap cuu)", :281 MZZDDM "Ma benh".
// Index.cshtml:168 ZYH "So noi tru" cho filter zyh cac trang con.
// OutHosPatQuery.cshtml:78 xm "Ten benh nhan", :94 zyh "So noi tru",
//   :97 cyts "So ngay xuat vien" (filter :23), :102 RecordStuMS
//   "Trang thai benh an" (key RecordStu giu nguyen). DeptName/cyzdmc
//   khong co trong view nay (dot-1532 sua cot/nhan, xem test dot-1532).
// Chi doi nhan hien thi: key/name/endpoint/thu tu cot/payload giu nguyen.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const sub = (name: string) => read(`src/app/trang-dau-benh-an/${name}/page.tsx`);
const chanDoan = sub('chan-doan');
const phauThuat = sub('phau-thuat');
const suaPhauThuat = sub('sua-phau-thuat');
const chinhSua = sub('chinh-sua');
const traCuu = sub('tra-cuu-xuat-vien');

describe('dot-1504 MRMS trang-dau subpage labels', () => {
  it('chan-doan: filter + field BAH/ZYH/zdmc/zddm dung MainDiag', () => {
    expect(chanDoan).toContain('{"name": "bah", "label": "Số bệnh án"}');
    expect(chanDoan).toContain('{"name": "zyh", "label": "Số nội trú"}');
    expect(chanDoan).toContain("{name:'zyh',label:'Số nội trú',required:true}");
    expect(chanDoan).toContain("{name:'bah',label:'Số bệnh án',required:true}");
    expect(chanDoan).toContain("{name:'zdmc',label:'Chẩn đoán xuất viện',required:true}");
    expect(chanDoan).toContain("{name:'zddm',label:'Mã bệnh',required:true}");
    expect(chanDoan).toContain('endpoint="/api/MainRecord/GetZdGridList"');
    expect(chanDoan).toContain('endpoint="/api/MainRecord/SubmitZdList"');
  });

  it('phau-thuat + sua-phau-thuat: BAH/ZYH/ssjcz* dung MainOplist/MainOpEdit', () => {
    for (const page of [phauThuat, suaPhauThuat]) {
      expect(page).toContain('{"name": "bah", "label": "Số bệnh án"}');
      expect(page).toContain('{"name": "zyh", "label": "Số nội trú"}');
      expect(page).toContain('endpoint="/api/MainRecord/GetOpGridList"');
    }
    expect(phauThuat).toContain("{name:'zyh',label:'Số nội trú',required:true}");
    expect(phauThuat).toContain("{name:'bah',label:'Số bệnh án',required:true}");
    expect(phauThuat).toContain("{name:'ssjczmc',label:'Tên phẫu thuật và thủ thuật',required:true}");
    expect(phauThuat).toContain("{name:'ssjczbm',label:'Phẫu thuật và Mã thủ thuật',required:true}");
    expect(phauThuat).toContain("{name:'ssjczrq',label:'Ngày phẫu thuật và thủ thuật',type:'date',required:true}");
    expect(phauThuat).toContain("{name:'sz',label:'Mã bác sĩ phẫu thuật chính (SZ)',required:true}");
  });

  it('chinh-sua: BAH So trang dau, XM Ho ten giu, PATID So benh an giu', () => {
    expect(chinhSua).toContain('{"name": "zyh", "label": "Số nội trú"}');
    expect(chinhSua).toContain("{name:'XM',label:'Họ tên',required:true}");
    expect(chinhSua).toContain("{name:'BAH',label:'Số trang đầu',required:true}");
    expect(chinhSua).toContain("{name:'zyhArchive',label:'Số nội trú',required:true}");
    expect(chinhSua).toContain("{name:'ZYCS',label:'Số lần nội trú',required:true}");
    expect(chinhSua).toContain("{name:'SFZH',label:'Số CMND/CCCD',required:true}");
    expect(chinhSua).toContain("{name:'MZZD',label:'Chẩn đoán ngoại trú (cấp cứu)',required:true}");
    expect(chinhSua).toContain("{name:'MZZDDM',label:'Mã bệnh',required:true}");
    expect(chinhSua).toContain("{name:'PATID',label:'Số bệnh án',required:true}");
    expect(chinhSua).not.toContain("{name:'BAH',label:'Số bệnh án'");
  });

  it('trang con con lai: filter zyh So noi tru, endpoint giu', () => {
    const cases: Array<[string, string]> = [
      ['thong-tin-benh-nhan', '/api/MainRecord/GetFormJson'],
      ['thong-tin-noi-tru', '/api/MainRecord/GetFormJson'],
      ['thong-tin-phi', '/api/MainRecord/GetFormJsonFee'],
      ['xem-truoc', '/api/MainRecord/GetFormJson'],
    ];
    for (const [name, endpoint] of cases) {
      const page = sub(name);
      expect(page).toContain('{"name": "zyh", "label": "Số nội trú"}');
      expect(page).toContain(`endpoint="${endpoint}"`);
    }
    expect(sub('thong-tin-benh-nhan')).toContain('theo mã/số nội trú');
  });

  it('tra-cuu-xuat-vien: cot dung OutHosPatQuery, thu tu cot giu', () => {
    const cols = [...traCuu.matchAll(/\{"key": "([^"]+)", "label": "([^"]+)"\}/g)]
      .map((m) => [m[1], m[2]]);
    // dot-1532: OutHosPatQuery khong co DeptName/cyzdmc; GetPatList khong
    // select DeptName (cot Khoa luon rong) -> sex/bqmc/BedCode dung goc
    // :80-96, cyzdmc nhan theo Receive.cshtml:447.
    expect(cols).toEqual([
      ['zyh', 'Số nội trú'],
      ['xm', 'Tên bệnh nhân'],
      ['sex', 'Giới tính'],
      ['bqmc', 'Khu bệnh'],
      ['BedCode', 'Số giường'],
      ['cyzdmc', 'Chẩn đoán xuất viện'],
      ['RecordStu', 'Trạng thái bệnh án'],
      ['cyts', 'Số ngày xuất viện'],
    ]);
    expect(traCuu).toContain('{"name": "cyts", "label": "Số ngày xuất viện"}');
    expect(traCuu).toContain('endpoint="/api/MainRecord/GetEMRPatGridList"');
  });

  it('khong con nhan cu o trang con (tru XM Ho ten chinh-sua dung goc)', () => {
    const pages = [chanDoan, phauThuat, suaPhauThuat, chinhSua, traCuu,
      sub('thong-tin-benh-nhan'), sub('thong-tin-noi-tru'),
      sub('thong-tin-phi'), sub('xem-truoc')];
    for (const page of pages) {
      for (const old of ['Số lưu trữ', 'Số nhập viện', 'Số lần nằm viện',
        'Số căn cước', 'Ngày sau ra viện', 'Số ngày sau ra viện',
        'Trạng thái hồ sơ', "'Tên chẩn đoán'", "'Mã chẩn đoán'",
        "'Tên phẫu thuật'", "'Mã phẫu thuật'", "'Ngày phẫu thuật'",
        "'Chẩn đoán ngoại trú'", "'Mã chẩn đoán ngoại trú'"]) {
        expect(page).not.toContain(old);
      }
    }
    for (const page of pages.filter((p) => p !== chinhSua)) {
      expect(page).not.toContain('"Họ tên"');
      expect(page).not.toContain("'Họ tên'");
    }
  });
});
