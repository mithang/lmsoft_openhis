import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-1404: ra write-action/rowAction params web-mrms doi chieu MRMS.API +
// goc .NET. Ten param FE gui deu khop ParityRequest/DTO (Newtonsoft
// case-insensitive); loi chac chan nam o nhan field khien nguoi dung nhap
// sai gia tri: keyValue/recordId/dataId backend doc la Id ban ghi
// (FindEntity(keyValue), zy_brjbxx.Id, mr_basy.Id) nhung nhan cu ghi
// "Ma loai phi/Ma khoa luu tru/Ma benh nhan" = code/ksbm/zyh -> backend
// "Khong tim thay". Rieng baksId (MrDept/SubmitForm) dung la ksbm
// (join b.baksId=c.ksbm) nen giu nhan "Ma khoa luu tru".
// MrFee sua ma code1/code2 trong -> MrFeeRepo ha Lev=1 + tinh lai Code:
// phai canh bao trong confirm.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const parity = read('src/components/MrmsParity.tsx');
const phi = read('src/app/danh-muc/phi/page.tsx');
const khoa = read('src/app/danh-muc/khoa/page.tsx');
const chiTietPhi = read('src/app/danh-muc/chi-tiet-phi/page.tsx');
const nhanHoSo = read('src/app/nhan-ho-so/page.tsx');
const trangDau = read('src/app/trang-dau-benh-an/page.tsx');
const chinhSua = read('src/app/trang-dau-benh-an/chinh-sua/page.tsx');
const phauThuat = read('src/app/trang-dau-benh-an/phau-thuat/page.tsx');

describe('dot-1404 MRMS write params labels', () => {
  it('keyValue xoa/sua la Id ban ghi, khong phai code/ksbm', () => {
    expect(phi).toContain("{name:'keyValue',label:'Mã bản ghi (Id, để trống khi thêm)'}");
    expect(phi).toContain("{name:'keyValue',label:'Mã bản ghi loại phí (Id)',required:true}");
    expect(phi).not.toContain("label:'Mã loại phí',required:true");
    expect(khoa).toContain("{name:'keyValue',label:'Mã bản ghi (Id, để trống khi thêm)'}");
    expect(khoa).toContain("{name:'keyValue',label:'Mã bản ghi khoa lưu trữ (Id)',required:true}");
    expect(chiTietPhi).toContain("{name:'keyValue',label:'Mã bản ghi quan hệ (Id)',required:true}");
  });

  it('baksId giu nhan Ma khoa luu tru (ksbm), recordId/dataId la Id', () => {
    expect(khoa).toContain("{name:'baksId',label:'Mã khoa lưu trữ',required:true}");
    expect(nhanHoSo).toContain("name:'recordId',label:'Mã hồ sơ ký nhận (Id dòng, nhiều mã cách nhau dấu phẩy)'");
    expect(nhanHoSo).not.toContain("label:'Mã bệnh nhân'");
    expect(trangDau).toContain("{name:'dataId',label:'Mã bản ghi hồ sơ (Id)',required:true}");
    expect(chinhSua).toContain("{name:'keyValue',label:'Mã bản ghi trang đầu (Id, không bắt buộc)'}");
  });

  it('SZ la ma bac si (StaffGh), khong phai ten', () => {
    expect(phauThuat).toContain("{name:'sz',label:'Mã bác sĩ phẫu thuật chính (SZ)',required:true}");
  });

  it('mrfee sua de trong code1/code2 thi confirm canh bao ha cap 1', () => {
    expect(parity).toContain("props.wrapKind === 'mrfee'");
    expect(parity).toContain('chuyển thành nhóm cấp 1 và được tính lại mã');
    expect(phi).toContain('để trống cả hai sẽ chuyển loại phí thành nhóm cấp 1');
  });

  it('ten param/endpoint ghi khong doi', () => {
    for (const ep of ['/api/MrFee/submitForm', '/api/MrFee/DeleteData']) expect(phi).toContain(ep);
    for (const ep of ['/api/MrDept/SubmitForm', '/api/MrDept/SubmitDicDept', '/api/MrDept/DeleteData']) expect(khoa).toContain(ep);
    expect(nhanHoSo).toContain('/api/Record/updateRecordStu');
    expect(trangDau).toContain('/api/MainRecord/guidang');
    expect(parity).toContain('entity: { code1: v.code1 || null, code2: v.code2 || null, name: v.Name, ShortCode: v.ShortCode || null }');
  });
});
