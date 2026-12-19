import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lookupObjectRows } from '@/lib/or-lookup';
import { cardtypeLabel, ryfsLabel, zybzLabel } from '@/lib/pat-enum-labels';

/**
 * dot-1403 (chồng dot-1395, residual dot-1365): map nhãn enum cột Pat
 * ryfs/cyfs/cardtype/zybz chỉ khi chắc chắn từ gốc .NET, thay mã thô:
 * - zybz EnumZYBZ 0/1/2/3/7/9 (mọi bản sao trùng; nhãn Description
 *   ClientEnum, formatter gốc Sett $.enum.getDescByValue).
 * - ryfs EnumRYTJ med_type Sett/Base 21/24/9925/23/9902/52/9904/9907/
 *   9921/9922/9; KHÔNG map hệ EMR/MRMS 1/2/3/4 (RYTJ trang đầu bệnh án,
 *   chưa chứng minh cột zy_brxxk.ryfs chứa hệ đó).
 * - cardtype EnumCardType Sett 0-6 (formatter gốc CardManagement).
 * - cyfs KHÔNG map cứng: dictionary DB SysItem Type='cqfs' bảo trì được,
 *   không seed trong repo; option cứng cũ đã comment, EnumCYQK là trường
 *   cyqk khác. dot-1418 nối dictionary cqfs thật qua BFF (test riêng
 *   dot1418), cột 'Phương thức ra khu' + format cyfsFormat.
 * Giá trị lạ giữ 'Mã X (chưa xác minh ý nghĩa)' (mẫu mzzybzLabel).
 * Payload/filter/edit-delete không đổi: chỉ Column.format hiển thị.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1403 OR Pat nhãn enum ryfs/cardtype/zybz, cyfs dictionary dot-1418', () => {
  it('zybz: đủ EnumZYBZ, số/chuỗi, lạ giữ mã', () => {
    expect(zybzLabel(0)).toBe('Nhập viện mới');
    expect(zybzLabel('1')).toBe('Đang ở khu bệnh');
    expect(zybzLabel(2)).toBe('Chờ quyết toán');
    expect(zybzLabel('3')).toBe('Đã xuất viện');
    expect(zybzLabel(7)).toBe('Đang chuyển khu');
    expect(zybzLabel('9')).toBe('Hồ sơ hủy');
    expect(zybzLabel('4')).toBe('Mã 4 (chưa xác minh ý nghĩa)');
    expect(zybzLabel('')).toBe('Chưa có dữ liệu');
    expect(zybzLabel(null)).toBe('Chưa có dữ liệu');
  });

  it('ryfs: chỉ hệ med_type Sett/Base, hệ EMR 1/2/3/4 giữ mã', () => {
    expect(ryfsLabel('21')).toBe('Nội trú thông thường');
    expect(ryfsLabel(24)).toBe('Cấp cứu chuyển nội trú');
    expect(ryfsLabel('9925')).toBe('Chuyển vào nội trú');
    expect(ryfsLabel('23')).toBe('Chuyển ra ngoài điều trị nội trú');
    expect(ryfsLabel('9902')).toBe('Nội trú bệnh hiểm nghèo');
    expect(ryfsLabel('52')).toBe('Nội trú sinh sản');
    expect(ryfsLabel('9904')).toBe('Nội trú hai bệnh trẻ em');
    expect(ryfsLabel('9907')).toBe('Nội trú lao kháng đa thuốc');
    expect(ryfsLabel('9921')).toBe('Trẻ sơ sinh nội trú theo mẹ');
    expect(ryfsLabel('9922')).toBe('120');
    expect(ryfsLabel('9')).toBe('Khác');
    for (const emr of ['1', '2', '3', '4']) {
      expect(ryfsLabel(emr), emr).toBe(`Mã ${emr} (chưa xác minh ý nghĩa)`);
    }
  });

  it('cardtype: đủ EnumCardType Sett 0-6, lạ giữ mã', () => {
    expect(cardtypeLabel('0')).toBe('Thẻ từ BHYT');
    expect(cardtypeLabel(1)).toBe('Thẻ ảo');
    expect(cardtypeLabel('2')).toBe('Thẻ BHXH');
    expect(cardtypeLabel('3')).toBe('Chứng từ điện tử BHYT');
    expect(cardtypeLabel('4')).toBe('CMND/CCCD(BHYT)');
    expect(cardtypeLabel('5')).toBe('Mã sức khỏe');
    expect(cardtypeLabel('6')).toBe('Quét khuôn mặt');
    expect(cardtypeLabel('7')).toBe('Mã 7 (chưa xác minh ý nghĩa)');
  });

  it('nhãn/mã có nguồn gốc .NET, không bịa', () => {
    const clientEnum = readRepo(
      'Newtouch.HIS.Center/NewtouchHIS.Base.Domain/EnumExtend/ClientEnum.cs',
    );
    for (const s of [
      '[Description("Nhập viện mới")]', 'Xry = 0', 'Bqz = 1', 'Djz = 2',
      'Ycy = 3', 'Zq = 7', 'Wry = 9',
      '[Description("Nội trú thông thường")]', 'mz = 21', 'jz = 24',
      'qtyljg = 9925', 'zwzzzy = 23', 'dbry = 9902', 'syzy = 52',
      'etlb = 9904', 'ndyzy = 9907', 'xsesmzy = 9921', 'Else = 9',
    ]) expect(clientEnum, s).toContain(s);
    const settEnums = readRepo('Newtouch.Sett.Infrastructure/Domain/Enums.cs');
    for (const s of [
      'CTK = 0', 'XNK = 1', 'YBJYK = 2', 'ybdzpz = 3', 'sfz = 4',
      'XNHJYK = 5', 'YBfACE = 6', '[Description("Quét khuôn mặt")]',
      'mz = 21', 'qtyljg = 9925',
    ]) expect(settEnums, s).toContain(s);
    expect(
      readRepo('Newtouch.Sett.Web/Areas/PatientManage/Views/HospiterRes/CardManagement.cshtml'),
    ).toContain('$.enum.getDescByValue("EnumCardType", cellvalue)');
    expect(
      readRepo('Newtouch.Sett.Web/Areas/PatientManage/Views/Inpatient/InPatientQueryIndex.cshtml'),
    ).toContain('$.enum.getDescByValue("EnumZYBZ", cellvalue)');
    // cyfs dictionary bảo trì được -> không map cứng, đọc thật ở dot-1418.
    const outArea = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Web/Areas/NurseManage/Views/WardMaintenance/OutAreaForm.cshtml',
    );
    expect(outArea).toContain('value.Type === "cqfs"');
    expect(outArea).toContain('20190313 sửathànhtừ điểncó thểBảo trì');
  });

  it('panel Pat nối format 3 cột enum + cyfs dictionary, payload không đổi', () => {
    const src = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(src).toContain("{key:'zybz',label:'Dấu hiệu đang nằm viện',format:zybzLabel}");
    expect(src).toContain("{key:'ryfs',label:'Hình thức nhập viện',format:ryfsLabel}");
    expect(src).toContain("{key:'cardtype',label:'Loại thẻ',format:cardtypeLabel}");
    expect(src).toContain("{key:'cyfs',label:'Phương thức ra khu',format:cyfsFormat}");
    expect(src).toContain("fetch('/api/dictionary/cqfs')");
    expect(src).toContain('buildParams={(v) => ({ zyh: v.zyh })}');
  });

  it('lookupObjectRows: format cột thắng mặc định, cột khác nguyên', () => {
    const rows = lookupObjectRows(
      { zybz: 1, ryfs: '21', cyfs: '2', cardtype: '1', xm: 'BN' },
      [
        { key: 'xm', label: 'Họ tên' },
        { key: 'zybz', label: 'Dấu hiệu đang nằm viện', format: zybzLabel },
        { key: 'ryfs', label: 'Hình thức nhập viện', format: ryfsLabel },
        { key: 'cyfs', label: 'Phương thức ra khu' },
        { key: 'cardtype', label: 'Loại thẻ', format: cardtypeLabel },
      ],
      (v) => String(v),
    );
    expect(rows).toEqual([
      { field: 'Họ tên', value: 'BN' },
      { field: 'Dấu hiệu đang nằm viện', value: 'Đang ở khu bệnh' },
      { field: 'Hình thức nhập viện', value: 'Nội trú thông thường' },
      { field: 'Phương thức ra khu', value: '2' },
      { field: 'Loại thẻ', value: 'Thẻ ảo' },
    ]);
  });
});
