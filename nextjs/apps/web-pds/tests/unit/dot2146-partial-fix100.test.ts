import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { outpatientPharmacyRows } from '@/components/OutpatientPharmacyClient';

/**
 * dot-2146 partial-fix100 (verify140): OutpatientPharmacyClient
 * callBff chi kiem Array.isArray(json.data) roi cast tran Row[],
 * data khong phai mang thanh [] rong gia, dong rac vo render
 * pick()/fmt(). Spec: 6 action doc Sett.API
 * OutpatientPharmacyService qua Q() List<Dictionary<string,object>>
 * (data hop le = mang dong object), BFF route tra nguyen data.
 * outpatientPharmacyRows loc cung chuan objectRows mrqc dot-2145:
 * giu dong object that, bo rac; khong phai mang / toan rac -> null
 * (caller nem loi tai, khong rong gia); mang rong that giu [].
 * Updatefyzt ghi (backend FAIL chua phe duyet F-API-01, ack chua
 * spec mang) giu khoan dung ack khong mang -> [].
 */
describe('dot-2146 web-pds outpatientPharmacyRows loc dong rac BFF', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('giu dong object that nguyen thu tu, bo null/so/chuoi/bool/mang long', () => {
    const a = { cfh: '1' };
    const b = { cfh: '2' };
    expect(outpatientPharmacyRows([a, null, 1, 'x', true, [b], undefined, b], 'GetfyMainInfoList')).toEqual([a, b]);
    expect(outpatientPharmacyRows([], 'WaitingDispenseMedicineQuery')).toEqual([]);
  });

  it('action doc: khong phai mang hoac toan dong rac -> null fail-closed', () => {
    for (const action of [
      'WaitingDispenseMedicineQuery',
      'GetpyParListBycfnm',
      'GetcfInfoBycfnm',
      'GetfyMainInfoList',
      'GetfyDetailInfoList',
      'DeliveryRpDetailQuery',
    ]) {
      for (const v of [null, undefined, {}, 'x', 1, true]) {
        expect(outpatientPharmacyRows(v, action), action).toBeNull();
      }
      expect(outpatientPharmacyRows([null, 'x', [1]], action), action).toBeNull();
    }
  });

  it('Updatefyzt: ack khong mang giu [] nhu cu, mang ack van loc rac', () => {
    for (const v of [null, undefined, {}, 'ok', 1, true]) {
      expect(outpatientPharmacyRows(v, 'Updatefyzt')).toEqual([]);
    }
    expect(outpatientPharmacyRows([{ ok: 1 }, null, 'x'], 'Updatefyzt')).toEqual([{ ok: 1 }]);
    expect(outpatientPharmacyRows([null, 'x'], 'Updatefyzt')).toEqual([]);
  });

  it('callBff qua helper + nem loi khi null, het cast tran json.data', () => {
    const s = read('src/components/OutpatientPharmacyClient.tsx');
    expect(s).toContain('const rows = outpatientPharmacyRows(json.data, action);');
    expect(s).toContain("if (rows === null) throw new Error('Dữ liệu phát thuốc trả về không đúng định dạng');");
    expect(s).not.toContain('return Array.isArray(json.data) ? (json.data as Row[]) : [];');
    // 5 call site doc + 1 ghi giu nguyen action/param.
    for (const a of [
      "callBff('GetfyMainInfoList'",
      "callBff('WaitingDispenseMedicineQuery'",
      "callBff('GetfyDetailInfoList'",
      "callBff('GetcfInfoBycfnm'",
      "callBff('GetpyParListBycfnm'",
      "callBff('Updatefyzt'",
    ]) {
      expect(s, a).toContain(a);
    }
  });

  it('spec BFF/backend: read actions List<Dictionary>, Updatefyzt FAIL chua phe duyet', () => {
    const lib = read('src/lib/outpatient-pharmacy.ts');
    expect(lib).toContain('OUTPATIENT_PHARMACY_READ_ACTIONS');
    expect(lib).toContain("'DeliveryRpDetailQuery'");
    expect(lib).toContain("OUTPATIENT_PHARMACY_WRITE_ACTIONS = ['Updatefyzt']");
    const route = read('src/app/api/pds/outpatient-pharmacy/route.ts');
    expect(route).toContain('const data = await callOutpatientPharmacy(');
  });
});
