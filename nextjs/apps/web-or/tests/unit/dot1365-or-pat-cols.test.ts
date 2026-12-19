import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1365 (chồng dot-1357, residual Pat dot-1352): đối chiếu từng trường
 * PatListVO còn lại với SQL populate + colModel/form gốc:
 * - DeptCode/WardCode: mã khoa/khu (CIS Next Khoa (mã)/Buồng (mã), panel
 *   OR WardName='Khu bệnh' nên WardCode='Mã khu bệnh').
 * - zybz: colModel EMR PatInfo 'Dấu hiệu đang nằm viện' (EnumZYBZ).
 * - rqrq/cqrq: form CIS EntryArea 'Vào khu Ngày', colModel EMR
 *   'Ngày ra khỏi khu'.
 * - ryfs: select Sett InPatientQuery 'Hình thức nhập viện' (giá trị mã
 *   EnumRYTJ 21/9925) -> 'Mã hình thức nhập viện'.
 * - cyfs: form CIS OutArea sel_cqfs 'Chuyển khu Phương thức' ghi vào
 *   zy_brxxk.cyfs (WardMaintenance) -> 'Mã phương thức ra khu' (dot-1418 đổi
 *   nhãn 'Phương thức ra khu' + join dictionary cqfs thật).
 * - cardtype: form Sett CardManagement 'Loại thẻ' (EnumCardType, giá trị
 *   mã) -> 'Mã loại thẻ'; cardno vẫn denied dot-1339, không khai.
 * dot-1623: DeptCode join tên khoa thật (GetsysDepartList) nhãn 'Khoa';
 * regex cột nhận format arrow để đủ 26 cột (ysgh catalogNameLabel).
 * SQL: GetPatInfo -> OPApplyDmnService.GetPatList, cả 2 nhánh đều select
 * đủ 8 trường. Residual giữ nguyên: sfqj (bool, chỉ cast brzt, không nhãn
 * gốc) và gdxmzxrq (không nơi ghi/nhãn gốc) — không khai, không bịa.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const ADDED: [string, string][] = [
  ['DeptCode', 'Khoa'],
  ['WardCode', 'Mã khu bệnh'],
  ['zybz', 'Dấu hiệu đang nằm viện'],
  ['rqrq', 'Ngày vào khu'],
  ['cqrq', 'Ngày ra khỏi khu'],
  ['ryfs', 'Hình thức nhập viện'],
  ['cyfs', 'Phương thức ra khu'],
  ['cardtype', 'Loại thẻ'],
];

describe('dot-1365 OR PatList cột ryfs/cyfs + mã còn lại', () => {
  it('panel GetPatInfo khai đúng 8 cột mới, không sfqj/gdxmzxrq/cardno', () => {
    const src = read('src/app/lich-mo/dang-ky/Client.tsx');
    const at = src.indexOf('endpoint="/api/OpApply/GetPatInfo"');
    expect(at).toBeGreaterThanOrEqual(0);
    const m = src.slice(at).match(/columns=\{\[([\s\S]*?)\]\}/);
    expect(m).toBeTruthy();
    const cols = [...m![1].matchAll(/\{key:'([^']+)',label:'([^']+)'(?:,format:(?:\w+|\(v\)=>\w+\(v,\w+\)))?\}/g)].map(
      (x) => [x[1], x[2]] as [string, string],
    );
    expect(cols).toHaveLength(26);
    for (const pair of ADDED) expect(cols).toContainEqual(pair);
    const keys = cols.map(([k]) => k);
    expect(keys).not.toContain('sfqj');
    expect(keys).not.toContain('gdxmzxrq');
    expect(keys).not.toContain('cardno');
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('8 key thuộc PatListVO và SQL GetPatList select cả 2 nhánh', () => {
    const vo = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/PatListVO.cs',
    );
    const svc = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs',
    );
    const getPatList = svc.slice(svc.indexOf('GetPatList('), svc.indexOf('GetPatInfobyzyh('));
    for (const [key] of ADDED) {
      expect(vo, key).toContain(` ${key} { get; set; }`);
      const selects = getPatList.split(`[${key}]`).length - 1;
      expect(selects, `${key} phải select ở cả 2 nhánh GetPatList`).toBeGreaterThanOrEqual(2);
    }
  });

  it('nhãn có nguồn gốc colModel/form, không bịa', () => {
    expect(
      readRepo('Newtouch.HIS.EMR/Newtouch.EMR.Web/Areas/MedicalRecordManage/Views/PatInfo/Index.cshtml'),
    ).toContain("label: 'Dấu hiệu đang nằm viện', name: 'zybz'");
    expect(
      readRepo('Newtouch.HIS.EMR/Newtouch.EMR.Web/Areas/MedicalRecordManage/Views/PatInfo/Index.cshtml'),
    ).toContain("label: 'Ngày ra khỏi khu', name: 'cqrq'");
    expect(
      readRepo('Newtouch.HIS.CIS/Newtouch.CIS.Web/Areas/NurseManage/Views/EntryRegistration/EntryAreaFrom.cshtml'),
    ).toContain('Vào khu Ngày');
    expect(
      readRepo('Newtouch.Sett.Web/Areas/PatientManage/Views/Inpatient/InPatientQueryIndex.cshtml'),
    ).toContain('Hình thức nhập viện');
    expect(
      readRepo('Newtouch.HIS.CIS/Newtouch.CIS.Web/Areas/NurseManage/Views/WardMaintenance/OutAreaForm.cshtml'),
    ).toContain('Chuyển khu Phương thức');
    expect(
      readRepo('Newtouch.Sett.Web/Areas/PatientManage/Views/HospiterRes/CardManagement.cshtml'),
    ).toContain('Loại thẻ');
  });
});
