import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  catalogNameLabel,
  parseAnesList,
  parseBqList,
  parseRoomList,
} from '@/lib/or-catalog-options';
import { lookupObjectRows } from '@/lib/or-lookup';

/**
 * dot-1574 OR residual chắc chắn gốc (stacked dot-1556 740ee0ffd):
 * dot-1556 để lại "cột mã bq/ks/oproom join Name (bq semantics khác theo
 * endpoint: nơi bqmc tên, nơi mã thô — join FE toàn cục sẽ sai)". Vòng
 * này chứng minh semantics TỪNG endpoint từ gốc rồi mới join:
 * - oproom = OR_Room.Code ở mọi grid/lookup (form gốc bindSelect
 *   GetRoomlist id=Code text=Name; SQL chỉ select oproom thô, filter
 *   oproom=@room) -> join Name qua GetRoomlist (allowlist sẵn có).
 * - bq MÃ: GetArrangeObjByApplyId a.bq + getRegistrationInfo b.bq
 *   (ety.bq=pat.WardCode, filter a.bq=@bq với value bqcode) -> join bqmc
 *   qua Getbqlist. bq TÊN: GetArrangeList d.bqmc bq + GetApplyInfoByKey
 *   bqmc bq (join xt_bq sẵn) -> giữ nguyên, KHÔNG qua helper.
 * - AnesCode = mã OR_Anesthesia (bindSelect GetAneslist id=AnesCode
 *   text=AnesName) -> cột lookup join AnesName, nhãn 'Phương pháp gây
 *   mê'; trang danh mục gay-me giữ cả mã+tên như gốc.
 * - ks = ety.ks=pat.DeptCode (mẫu phí mb.ks join d.code) là MÃ khoa;
 *   chưa có danh mục khoa trong allowlist parity -> nhãn trung thực
 *   'Mã khoa', không bịa tên (residual join tên khoa để lại).
 * Chưa tải/lỗi tải -> mã gốc; mã lạ sau khi tải -> Mã X chưa xác minh;
 * rỗng -> '—' (mẫu qkdj dot-1497). Chỉ hiển thị; payload/filter/key
 * không đổi, không or-api.ts/Shell/backend/allowlist mới.
 * Residual để lại: join tên khoa ks (cần BFF danh mục khoa riêng), ch
 * (writer gốc lẫn pat.ch/pat.cwmc nên chưa chắc mã hay tên).
 * Tên fixture cố ý khác dữ liệu thật để chứng minh nhãn lấy từ danh mục
 * truyền vào, không map cứng.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

const ROOMS = parseRoomList([
  { Code: 'P1', Name: 'Phòng fixture một' },
  { Code: 'P2', Name: 'Phòng fixture hai' },
]);
const BQS = parseBqList([{ bqcode: 'BQ1', bqmc: 'Khu fixture một' }]);
const ANES = parseAnesList([{ AnesCode: 'GM1', AnesName: 'Gây mê fixture' }]);

describe('dot-1574 catalogNameLabel join Name danh mục gốc', () => {
  it('mã có trong danh mục -> Name thật (room/bq/anes)', () => {
    expect(catalogNameLabel('P1', ROOMS)).toBe('Phòng fixture một');
    expect(catalogNameLabel(' P2 ', ROOMS)).toBe('Phòng fixture hai');
    expect(catalogNameLabel('BQ1', BQS)).toBe('Khu fixture một');
    expect(catalogNameLabel('GM1', ANES)).toBe('Gây mê fixture');
  });

  it('chưa tải/lỗi (null) -> mã gốc; lạ/rỗng danh mục -> chưa xác minh; rỗng -> —', () => {
    expect(catalogNameLabel('P1', null)).toBe('P1');
    expect(catalogNameLabel('P1', undefined)).toBe('P1');
    expect(catalogNameLabel('PX', ROOMS)).toBe('Mã PX (chưa xác minh ý nghĩa)');
    expect(catalogNameLabel('P1', [])).toBe('Mã P1 (chưa xác minh ý nghĩa)');
    expect(catalogNameLabel('', ROOMS)).toBe('—');
    expect(catalogNameLabel('   ', null)).toBe('—');
    expect(catalogNameLabel(null, ROOMS)).toBe('—');
    expect(catalogNameLabel(undefined, null)).toBe('—');
  });

  it('panel object-mode: bq mã hiện tên khu, rỗng bỏ dòng như cũ', () => {
    const cols = [
      { key: 'bq', label: 'Khu bệnh', format: (v: unknown) => catalogNameLabel(v, BQS) },
      { key: 'oproom', label: 'Phòng mổ', format: (v: unknown) => catalogNameLabel(v, ROOMS) },
    ];
    const fmt = (v: unknown) => String(v);
    expect(lookupObjectRows({ bq: 'BQ1', oproom: 'P2' }, cols, fmt)).toEqual([
      { field: 'Khu bệnh', value: 'Khu fixture một' },
      { field: 'Phòng mổ', value: 'Phòng fixture hai' },
    ]);
    expect(lookupObjectRows({ bq: '  ', oproom: null }, cols, fmt)).toEqual([]);
  });
});

describe('dot-1574 wiring từng bề mặt theo semantics endpoint', () => {
  it('oproom join Name: sap-xep/dang-ky-sau-mo/bao-cao/phi-mo/dashboard', () => {
    expect(count(read('src/app/sap-xep/Client.tsx'), 'catalogNameLabel(v,roomOptions)')).toBe(1);
    // grid + lookup oproom, lookup bq + AnesCode = 4
    const dk = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    expect(count(dk, 'catalogNameLabel(v,roomOptions)')).toBe(2);
    expect(count(dk, 'catalogNameLabel(v,bqOptions)')).toBe(1);
    expect(count(dk, 'catalogNameLabel(v,anesOptions)')).toBe(1);
    expect(dk).toContain("{key:'AnesCode',label:'Phương pháp gây mê'");
    const bc = read('src/app/bao-cao/Client.tsx');
    expect(bc).toContain("useCatalogOptions('/api/Common/GetRoomlist', parseRoomList)");
    expect(count(bc, 'catalogNameLabel(v,roomOptions)')).toBe(2);
    const pm = read('src/app/phi-mo/Client.tsx');
    expect(pm).toContain("useCatalogOptions('/api/Common/GetRoomlist', parseRoomList)");
    expect(count(pm, 'catalogNameLabel(v,roomOptions)')).toBe(1);
    const dash = read('src/app/page.tsx');
    expect(dash).toContain("callParity(parityOperator, '/api/Common/GetRoomlist', {}, ssoToken)");
    expect(dash).toContain('catalogNameLabel(r.oproom, roomOptions)');
    // Payload ghi giữ nguyên Code, không gửi Name.
    expect(read('src/app/sap-xep/Client.tsx')).toContain('oproom: v.oproom || null');
    expect(dk).toContain('oproom: v.oproom || null');
  });

  it('sap-xep/chi-tiet: panel1 bq mã join, panel2 bq tên giữ nguyên, ks join tên khoa dot-1623', () => {
    const t = read('src/app/sap-xep/chi-tiet/Client.tsx');
    // bq panel1 + oproom + AnesCode x2 = 4; panel2 bq KHÔNG format.
    expect(count(t, 'catalogNameLabel(v,bqOptions)')).toBe(1);
    expect(count(t, 'catalogNameLabel(v,roomOptions)')).toBe(1);
    expect(count(t, 'catalogNameLabel(v,anesOptions)')).toBe(2);
    expect(t).toContain("{key:'bq',label:'Khu bệnh'},{key:'ch',label:'Số giường'},{key:'ryrq'");
    // dot-1623: ks join tên khoa thật, hết nhãn mã trần.
    expect(count(t, "{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}")).toBe(2);
    expect(t).not.toContain("{key:'ks',label:'Mã khoa'}");
    expect(t).not.toContain("label:'Mã gây mê'");
  });

  it('lich-mo/chi-tiet AnesCode join AnesName, bqmc mã join tên dot-1657; gay-me giữ mã+tên', () => {
    const t = read('src/app/lich-mo/chi-tiet/Client.tsx');
    expect(count(t, 'catalogNameLabel(v,anesOptions)')).toBe(1);
    // dot-1657: bqmc GetFormJson không phải tên sẵn — trước đây luôn
    // null (MapperTo bỏ qua bqmc/bedcode/zdmc khác tên entity), nay
    // backend điền bqmc=ety.bq MÃ WardCode nên join Getbqlist.
    expect(t).toContain("{key:'bqmc',label:'Khu bệnh',format:(v)=>catalogNameLabel(v,bqOptions)}");
    const gm = read('src/app/gay-me/page.tsx');
    expect(gm).toContain("{key:'AnesCode',label:'Mã gây mê'}");
    expect(gm).toContain("{key:'AnesName',label:'Tên gây mê'}");
  });

  it('mau-phi ks join tên khoa ở grid + lookup (dot-1623)', () => {
    const t = read('src/app/mau-phi/Client.tsx');
    expect(t).toContain("{ key: 'ks', label: 'Khoa hạng mục thu phí', format: (v) => departmentNameLabel(v, deptNames) }");
    expect(t).toContain("{key:'TemplateEntity.ks',label:'Khoa hạng mục thu phí',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(t).not.toContain("label: 'Mã khoa hạng mục thu phí'");
  });

  it('không mở allowlist mới: GetRoomlist/Getbqlist/GetAneslist đã có sẵn', () => {
    const allow = read('src/lib/or-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/Common/GetRoomlist' }");
    expect(allow).toContain("{ path: '/api/Common/Getbqlist' }");
    expect(allow).toContain("{ path: '/api/Common/GetAneslist' }");
  });
});

describe('dot-1574 provenance gốc semantics bq/ks/oproom', () => {
  it('writer gốc: ks=DeptCode, bq=WardCode (mã)', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs');
    expect(svc).toContain('ety.ks = pat.DeptCode;');
    expect(svc).toContain('ety.bq = pat.WardCode;');
  });

  it('SQL gốc: bq tên ở GetArrangeList/GetApplyInfoByKey, bq mã ở GetArrangeObjByApplyId', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OpArrangementDmnService.cs');
    expect(svc).toContain('d.bqmc bq');
    expect(svc).toContain('bqmc bq');
    expect(svc).toContain('a.ks,a.bq,a.ch');
    expect(svc).toContain('and oproom=@room');
  });

  it('mẫu phí ks join department code; GetRoomlist Code/Name', () => {
    const charge = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/SysChargeItemDmnService.cs');
    expect(charge).toContain('mb.ks=d.code');
    const common = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/CommonDmnService.cs');
    expect(common).toContain('FROM [dbo].[OR_Room]');
    expect(common).toContain('[Code],[Name]');
  });
});
