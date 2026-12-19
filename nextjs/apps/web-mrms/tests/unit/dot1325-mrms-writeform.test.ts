import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-1325: fix 4 defect ParityWriteForm (mrms-writeform-fields-scan.md).
// zd: diagCode là hằng 'DiagnosticSave' của gốc MainEdit.cshtml, không phơi ô nhập;
// zd/op: dto phải kèm ZYH (insert ghi v.ZYH, lưới lọc ZYH=@zyh);
// mrfee: gửi code1/code2/name/ShortCode đúng gốc MrFee/Form.cshtml (Code/ParentCode repo không đọc);
// patbasic: PATID/YLFKFS/LYFS bắt buộc ở PatBasicCheck + reldto:{} tránh NRE.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const parity = read('src/components/MrmsParity.tsx');
const chanDoan = read('src/app/trang-dau-benh-an/chan-doan/page.tsx');
const phauThuat = read('src/app/trang-dau-benh-an/phau-thuat/page.tsx');
const chinhSua = read('src/app/trang-dau-benh-an/chinh-sua/page.tsx');
const phi = read('src/app/danh-muc/phi/page.tsx');

describe('dot-1325 MRMS ParityWriteForm fields', () => {
  it('wrap zd ghim DiagnosticSave + dto.ZYH, op thêm ZYH', () => {
    expect(parity).toContain("diagCode: 'DiagnosticSave'");
    expect(parity).not.toContain('diagCode: v.diagCode');
    expect(parity).toContain('dto: [{ BAH: v.bah, ZYH: v.zyh, JBMC: v.zdmc, JBDM: v.zddm }]');
    expect(parity).toContain('dto: [{ BAH: v.bah, ZYH: v.zyh, SSJCZMC: v.ssjczmc');
  });

  it('chan-doan bỏ field diagCode, phau-thuat thêm zyh bắt buộc', () => {
    expect(chanDoan).not.toContain("name:'diagCode'");
    expect(chanDoan).toContain("{name:'zyh',label:'Số nội trú',required:true}");
    expect(phauThuat).toContain("{name:'zyh',label:'Số nội trú',required:true}");
  });

  it('wrap mrfee gửi code1/code2/name/ShortCode, page phi bỏ diagCode/ParentCode', () => {
    expect(parity).toContain('entity: { code1: v.code1 || null, code2: v.code2 || null, name: v.Name, ShortCode: v.ShortCode || null }');
    expect(parity).not.toContain('ParentCode: v.ParentCode');
    expect(phi).toContain("{name:'code1',label:'Nhóm thu phí cấp 1'}");
    expect(phi).toContain("{name:'code2',label:'Nhóm thu phí cấp 2'}");
    // dot-1532: nhan ShortCode tho -> "Ma viet tat" (MrFeeRepo.cs:59).
    expect(phi).toContain("{name:'ShortCode',label:'Mã viết tắt'}");
    expect(phi).not.toContain("name:'diagCode'");
    expect(phi).not.toContain("name:'ParentCode'");
  });

  it('patbasic thêm reldto:{} và chinh-sua thêm PATID/YLFKFS/LYFS bắt buộc đúng enum gốc', () => {
    expect(parity).toContain('ZYH: v.zyhArchive }, reldto: {} }');
    expect(chinhSua).toContain("{name:'PATID',label:'Số bệnh án',required:true}");
    // YLFKFS: option tĩnh gốc MainPatInfo.cshtml (1 Tự trả, 2 Bảo hiểm y tế).
    expect(chinhSua).toContain("{value:'1',label:'1 — Tự trả'}");
    expect(chinhSua).toContain("{value:'2',label:'2 — Bảo hiểm y tế'}");
    // LYFS: EnumLyfs (ClientEnum.cs) 1..5,9.
    for (const v of ['1', '2', '3', '4', '5', '9']) {
      expect(chinhSua).toContain(`{value:'${v}',label:'${v} — `);
    }
    expect(chinhSua).toContain('5 — Tử vong');
    expect(chinhSua).toContain('9 — Khác');
  });
});
