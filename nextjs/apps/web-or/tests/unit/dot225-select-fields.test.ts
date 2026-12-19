import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: trường select cố định theo form gốc OR (djzt/sqlx/sszt/ssjb/mzzybz/zt/isgl/isjun). */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 trường select OR', () => {
  it('OrParity render select từ options và áp dụng defaultValue', () => {
    const panel = read('src/components/OrParity.tsx');
    expect(panel).toContain("'select'");
    expect(panel).toContain('options?: { value: string; label: string }[];');
    expect(panel).toContain('defaultValue?: string;');
    expect(panel).toContain("f.type === 'select'");
    expect(panel).toContain('initialValues(fields)');
    expect(panel).toContain('initialValues(filters)');
  });

  it('djzt là select EnumSSdjzt 1/2/3 ở 3 trang lọc', () => {
    for (const rel of [
      'src/app/bao-cao/Client.tsx',
      'src/app/ca-mo/dang-ky-sau-mo/Client.tsx',
      'src/app/lich-mo/Client.tsx',
    ]) {
      const t = read(rel);
      expect(t).toContain("name:'djzt',label:'Trạng thái đăng ký',type:'select'");
      expect(t).toContain("{value:'1',label:'Chờ đăng ký'}");
      expect(t).toContain("{value:'2',label:'Đã đăng ký'}");
      expect(t).toContain("{value:'3',label:'Hủy đăng ký'}");
    }
  });

  it('sqlx/sszt/ssjb là select enum gốc', () => {
    const lich = read('src/app/lich-mo/Client.tsx');
    expect(lich).toContain("name:'sqlx',label:'Trạng thái đơn',type:'select'");
    expect(lich).toContain("{value:'1',label:'Chờ duyệt'}"); // dot-1482: EnumSqzt gốc
    const sap = read('src/app/sap-xep/Client.tsx');
    expect(sap).toContain("name:'sszt',label:'Trạng thái phẫu thuật',type:'select'");
    for (const v of ['1', '2', '3', '4']) expect(sap).toContain(`value:'${v}'`);
    const ca = read('src/app/ca-mo/Client.tsx');
    expect(ca).toContain("name:'ssjb',label:'Cấp phẫu thuật',type:'select'");
    expect(ca).toContain("{value:'4',label:'Cấp IV'}");
  });

  it('mẫu phí mzzybz 0/1/2 và zt true/false là select; isgl/isjun 0/1 bắt buộc', () => {
    const mau = read('src/app/mau-phi/Client.tsx');
    expect(mau).toContain("name: 'mzzybz', label: 'Ngoại/nội trú', type: 'select'");
    expect(mau).toContain("name: 'zt', label: 'Hiệu lực', type: 'select'");
    expect(mau).toContain("{ value: 'false', label: 'Không hiệu lực' }");
    for (const rel of [
      'src/app/ca-mo/dang-ky-sau-mo/Client.tsx',
      'src/app/lich-mo/dang-ky/Client.tsx',
      'src/app/sap-xep/Client.tsx',
    ]) {
      expect(read(rel)).toContain("name:'isgl',label:'Cách ly',type:'select',required:true");
    }
    expect(read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx')).toContain(
      "name:'isjun',label:'Vô khuẩn',type:'select',required:true",
    );
  });
});
