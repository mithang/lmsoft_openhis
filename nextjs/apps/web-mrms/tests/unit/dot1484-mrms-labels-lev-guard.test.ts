import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MRFEE_CODE2_WITHOUT_CODE1_MESSAGE, mrfeeCode2WithoutCode1 } from '../../src/lib/mrfee-lev-guard';

// dot-1484: (1) nhan trang-dau-benh-an dung goc .NET
// MRHomePage/Views/MainRecord/Index.cshtml colModel :152-197:
// BAH "So benh an":152, XM "Ten benh nhan":153, XB "Gioi tinh":155,
// NL "Tuoi":167, ZYH "So noi tru":168, CYKB "Khoa xuat vien":170,
// MZZD "Chan doan":172, bazt "Trang thai benh an":197.
// Nhan cu viet tat/sai nghia: So luu tru/So nhap vien/Ho ten/Gioi/
// Khoa/Trang thai BA. Key hoa BAH/ZYH/XM/XB/NL/CYKB/MZZD/bazt giu
// nguyen (dot-1307), prop prefill dot-1437 + nhan dataId dot-1404 giu.
// (2) MrFee guard code1 trong + code2 co: goc MrFee/Form.cshtml:14,100-108
// cascade code2 theo code1 nen to hop nay khong tao duoc; MrFeeRepo
// SubmitForm sua :99-103 / them :162-166 chi xet code1 null la Lev=1,
// bo qua code2 im lang. Guard chan truoc confirm, payload hop le khong doi.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const trangDau = read('src/app/trang-dau-benh-an/page.tsx');
const parity = read('src/components/MrmsParity.tsx');
const phi = read('src/app/danh-muc/phi/page.tsx');

describe('dot-1484 MRMS trang-dau labels', () => {
  it('8 cap (key,label) dung goc, dung thu tu hien tai', () => {
    const cols = [...trangDau.matchAll(/\{"key": "([^"]+)", "label": "([^"]+)"\}/g)]
      .map((m) => [m[1], m[2]]);
    expect(cols).toEqual([
      ['BAH', 'Số bệnh án'],
      ['ZYH', 'Số nội trú'],
      ['XM', 'Tên bệnh nhân'],
      ['XB', 'Giới tính'],
      ['NL', 'Tuổi'],
      ['CYKB', 'Khoa xuất viện'],
      ['MZZD', 'Chẩn đoán'],
      ['bazt', 'Trạng thái bệnh án'],
    ]);
  });

  it('khong con nhan viet tat cu, khong con key thuong ks/zd', () => {
    for (const old of ['"Số lưu trữ"', '"Số nhập viện"', '"Họ tên"', '"Giới"', '"Khoa"', '"Trạng thái BA"']) {
      expect(trangDau).not.toContain(`"label": ${old}`);
    }
    for (const k of ['bah', 'zyh', 'xm', 'xb', 'nl', 'ks', 'zd']) {
      expect(trangDau).not.toContain(`"key": "${k}"`);
    }
  });

  it('prefill dot-1437 + nhan dataId dot-1404 + endpoint giu nguyen', () => {
    expect(trangDau).toContain('prefillIdChannel="mrms-trang-dau" prefillRowKeys={[\'Id\']} endpoint="/api/MainRecord/GetGridList"');
    expect(trangDau).toContain('prefillIdChannel="mrms-trang-dau" prefillIdField="dataId"');
    expect(trangDau).toContain("{name:'dataId',label:'Mã bản ghi hồ sơ (Id)',required:true}");
    expect(trangDau).toContain('endpoint="/api/MainRecord/guidang"');
  });
});

describe('dot-1484 MrFee Lev guard', () => {
  it('chan code1 trong + code2 co (ke ca khoang trang)', () => {
    expect(mrfeeCode2WithoutCode1({ code1: '', code2: '02' })).toBe(true);
    expect(mrfeeCode2WithoutCode1({ code1: '   ', code2: '02' })).toBe(true);
    expect(mrfeeCode2WithoutCode1({ code2: '02' })).toBe(true);
  });

  it('to hop hop le khong chan: ca hai trong / co code1 / co ca hai', () => {
    expect(mrfeeCode2WithoutCode1({ code1: '', code2: '' })).toBe(false);
    expect(mrfeeCode2WithoutCode1({})).toBe(false);
    expect(mrfeeCode2WithoutCode1({ code1: '01', code2: '' })).toBe(false);
    expect(mrfeeCode2WithoutCode1({ code1: '01', code2: '02' })).toBe(false);
  });

  it('guard gan trong ParityWriteForm truoc confirm, chi wrapKind mrfee', () => {
    expect(parity).toContain("props.wrapKind === 'mrfee' && mrfeeCode2WithoutCode1(values)");
    expect(parity).toContain('setError(MRFEE_CODE2_WITHOUT_CODE1_MESSAGE); return;');
    expect(parity.indexOf('mrfeeCode2WithoutCode1(values)')).toBeLessThan(parity.indexOf('window.confirm(confirmMsg)'));
    expect(MRFEE_CODE2_WITHOUT_CODE1_MESSAGE).toContain('mã cấp 2 bị bỏ qua');
    expect(phi).toContain('để trống cấp 1 mà có cấp 2 sẽ bị chặn');
  });

  it('payload mrfee + canh bao dot-1404 giu nguyen', () => {
    expect(parity).toContain('entity: { code1: v.code1 || null, code2: v.code2 || null, name: v.Name, ShortCode: v.ShortCode || null }');
    expect(parity).toContain('chuyển thành nhóm cấp 1 và được tính lại mã');
    expect(phi).toContain('để trống cả hai sẽ chuyển loại phí thành nhóm cấp 1');
  });
});
