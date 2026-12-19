import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lookupObjectRows } from '@/lib/or-lookup';

/**
 * dot-1346 (raw-headers-scan §2.6/5.5, chồng dot-1339): 7 LookupPanel OR
 * không khai `columns` render mọi scalar object qua fieldLabel fallback
 * ('Trường dữ liệu' trùng) — object-mode còn bỏ qua `columns` kể cả khi khai.
 * Fix: khai cột nghiệp vụ tường minh theo VO/endpoint gốc (key thật, giữ
 * PascalCase serializer) + OrParity object-mode dùng lookupObjectRows.
 * Test khóa: đúng key+nhãn+thứ tự từng panel, key thuộc VO thật, không cột
 * denied dot-1339 (OrganizeId/birth/csrq/lxrdh/sfzh/sfz/cardno...), nhãn
 * không phải 'Trường dữ liệu'. Residual ss/SysList + ssdm/ssmcn string[]
 * đã chốt ở dot-1371 (nestedSections whitelist + nối mảng scalar) và
 * dot-1384 (ssmcn = tên mọi phẫu thuật expand nên nhãn 'Tên phẫu thuật').
 * dot-1352 bổ sung cột nghiệp vụ còn thiếu theo nhận xét verify W253:
 * Registration bq/ch/zd/ryzdmc/ssjb/sssqsj/ssapsj/shuxl/shixl/zrxl/zcxl/
 * shbq/memo (SQL getRegistrationInfo có select), Pat cyzdmc/Memo,
 * Arrange ssxh/ysgh/zlys3/zlys4 (SQL có select), ApplyVO ysgh/mzysName
 * (mzysName đúng VO nhưng backend chưa populate — residual, cột rỗng
 * tới khi SQL/controller điền; OpApplyDTO/mẫu phí/arrangeId đã đủ).
 * dot-1365 chốt residual Pat dot-1352 theo VO/SQL/colModel-form gốc:
 * +DeptCode/WardCode/zybz/rqrq/cqrq/ryfs/cyfs/cardtype (SQL GetPatList
 * cả 2 nhánh đều select; nhãn EMR/CIS/Sett gốc, mã giữ tiền tố Mã).
 * sfqj/gdxmzxrq không nhãn gốc chắc chắn — giữ residual, không khai.
 * dot-1623 sửa drift kỳ vọng (không nới khóa): AnesCode đã join AnesName
 * nhãn 'Phương pháp gây mê' (dot-1574), ks/DeptCode join tên khoa nhãn
 * 'Khoa'/'Khoa hạng mục thu phí' (dot-1623), ch/bedcode nhãn gốc
 * 'Số giường', mẫu phí mzzybz/zt nhãn hiện hành, sqzt panel Arrange
 * 'Trạng thái phẫu thuật' (dot-1649 arrangeListSsztLabel+formatEmpty);
 * regex declaredColumns nhận cả formatEmpty:true và
 * format arrow (v)=>helper(v,options) — trước đây cột format arrow bị
 * bỏ qua im lặng khỏi phép so key+nhãn+thứ tự.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const DENIED = new Set([
  'organizeid', 'toporganizeid', 'birth', 'csrq', 'lxrdh',
  'sfzh', 'sfz', 'sfzhm', 'cardno', 'zjh',
]);

function voProps(rel: string): Set<string> {
  const src = readRepo(rel);
  return new Set([...src.matchAll(/public\s+[\w<>\[\]?]+\s+(\w+)\s*\{/g)].map((m) => m[1]));
}

interface Panel {
  file: string;
  endpoint: string;
  vo: string[];
  columns: [string, string][];
}

const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const PANELS: Panel[] = [
  {
    file: 'src/app/ca-mo/dang-ky-sau-mo/Client.tsx',
    endpoint: '/api/OpRegister/getRegistrationInfo',
    vo: [`${INFRA}/ValueObjects/RegistrationListVO.cs`],
    columns: [
      ['applyno', 'Số đơn'], ['zyh', 'Số nhập viện'], ['xm', 'Họ tên'], ['xb', 'Giới tính'],
      ['nl', 'Tuổi'], ['bq', 'Khu bệnh'], ['ch', 'Số giường'], ['ssxh', 'Số đăng ký'],
      ['zd', 'Chẩn đoán'], ['ryzdmc', 'Chẩn đoán nhập viện'], ['ssmc', 'Phẫu thuật'],
      ['ssdm', 'Mã phẫu thuật'], ['sszdmc', 'Chẩn đoán phẫu thuật'], ['ssjb', 'Cấp phẫu thuật'],
      ['oproom', 'Phòng mổ'], ['oporder', 'Thứ tự mổ'], ['AnesCode', 'Phương pháp gây mê'],
      ['ssbw', 'Vị trí mổ'], ['qkdj', 'Cấp vết mổ'], ['isgl', 'Cách ly'], ['isjun', 'Vô khuẩn'],
      ['sssqsj', 'Thời gian đăng ký mổ'], ['ssapsj', 'Thời gian xếp lịch'],
      ['sskssj', 'Giờ bắt đầu mổ'], ['ssjssj', 'Giờ kết thúc mổ'],
      ['shuxl', 'Lượng truyền máu'], ['shixl', 'Lượng mất máu'], ['zrxl', 'Tổng lượng vào'],
      ['zcxl', 'Tổng lượng ra'], ['shbq', 'Tình trạng bệnh'], ['ysxm', 'Bác sĩ mổ chính'],
      ['zlys1name', 'Phụ mổ 1'], ['zlys2name', 'Phụ mổ 2'], ['xhhsname', 'Y tá lưu động'],
      ['xshsname', 'Y tá rửa tay'], ['mzysname', 'Bác sĩ gây mê'], ['memo', 'Ghi chú'],
      ['arrangeId', 'Mã lịch'],
    ],
  },
  {
    file: 'src/app/lich-mo/chi-tiet/Client.tsx',
    endpoint: '/api/OpApply/GetFormJson',
    vo: [`${INFRA}/DTO/InputDto/OpApplyDTO.cs`],
    columns: [
      ['Applyno', 'Số đơn'], ['zyh', 'Số nhập viện'], ['bqmc', 'Khu bệnh'], ['bedcode', 'Số giường'],
      ['zdmc', 'Chẩn đoán'], ['ssmcn', 'Tên phẫu thuật'], ['ssdm', 'Mã phẫu thuật'],
      ['sssj', 'Thời gian mổ dự kiến'], ['ssbw', 'Vị trí mổ'],
      ['AnesCode', 'Phương pháp gây mê'], ['ysgh', 'Mã bác sĩ mổ'], ['ysxm', 'Tên bác sĩ mổ'],
      ['mzys', 'Mã bác sĩ gây mê'], ['mzysxm', 'Tên bác sĩ gây mê'], ['isgl', 'Cách ly'],
      ['sqzt', 'Trạng thái đơn'],
    ],
  },
  {
    file: 'src/app/lich-mo/dang-ky/Client.tsx',
    endpoint: '/api/OpApply/GetPatInfo',
    vo: [`${INFRA}/ValueObjects/PatListVO.cs`],
    columns: [
      ['zyh', 'Số nhập viện'], ['blh', 'Số bệnh án'], ['xm', 'Họ tên'], ['sex', 'Giới tính'],
      ['nl', 'Tuổi'], ['DeptCode', 'Khoa'], ['WardCode', 'Mã khu bệnh'],
      ['WardName', 'Khu bệnh'], ['ch', 'Số giường'], ['cwmc', 'Tên giường'],
      ['zybz', 'Dấu hiệu đang nằm viện'], ['ryrq', 'Ngày nhập viện'],
      ['rqrq', 'Ngày vào khu'], ['cqrq', 'Ngày ra khỏi khu'], ['zdmc', 'Chẩn đoán'],
      ['cyzdmc', 'Chẩn đoán ra viện'], ['ryfs', 'Hình thức nhập viện'],
      ['cyfs', 'Phương thức ra khu'], ['brxzmc', 'Loại bệnh nhân'],
      ['cardtype', 'Loại thẻ'], ['hljb', 'Cấp chăm sóc'], ['wzjb', 'Cấp bệnh nặng'],
      ['ysgh', 'Bác sĩ điều trị'], ['lxr', 'Người liên hệ'],
      ['lxrgx', 'Quan hệ người liên hệ'], ['Memo', 'Ghi chú'],
    ],
  },
  {
    file: 'src/app/mau-phi/Client.tsx',
    endpoint: '/api/SysChargeTemplate/ChargeTemplate_EditForm_Data',
    vo: [
      `${INFRA}/ValueObjects/SysChargeTemplateInfoVM.cs`,
      `${INFRA}/DTO/InputDto/SysChargeTemplateDto.cs`,
    ],
    columns: [
      ['TemplateEntity.sfmbbh', 'Số mẫu'], ['TemplateEntity.sfmb', 'Mã mẫu'],
      ['TemplateEntity.sfmbmc', 'Tên mẫu'], ['TemplateEntity.mzzybz', 'Dấu hiệu ngoại trú/nội trú'],
      ['TemplateEntity.kffw', 'Phạm vi'], ['TemplateEntity.ks', 'Khoa hạng mục thu phí'],
      ['TemplateEntity.zt', 'Hiệu lực'],
    ],
  },
  {
    file: 'src/app/sap-xep/chi-tiet/Client.tsx',
    endpoint: '/api/OpArrangement/GetArrangeObjByApplyId',
    vo: [`${INFRA}/ValueObjects/ArrangeListVO.cs`],
    columns: [
      ['Applyno', 'Số đơn'], ['ssxh', 'Số đăng ký'], ['zyh', 'Số nhập viện'], ['xm', 'Họ tên'],
      ['xb', 'Giới tính'], ['nl', 'Tuổi'], ['ks', 'Khoa'], ['bq', 'Khu bệnh'], ['ch', 'Số giường'],
      ['zd', 'Chẩn đoán'], ['sqzt', 'Trạng thái phẫu thuật'], ['ssmc', 'Phẫu thuật'],
      ['ssdm', 'Mã phẫu thuật'], ['sssj', 'Thời gian mổ'], ['oproom', 'Phòng mổ'],
      ['oporder', 'Thứ tự mổ'], ['AnesCode', 'Phương pháp gây mê'], ['ssbw', 'Vị trí mổ'],
      ['ysgh', 'Mã bác sĩ mổ chính'], ['ysxm', 'Bác sĩ mổ chính'], ['zlys1name', 'Phụ mổ 1'],
      ['zlys2name', 'Phụ mổ 2'], ['zlys3', 'Phụ mổ 3'], ['zlys4', 'Phụ mổ 4'],
      ['xhhsname', 'Y tá lưu động'], ['xshsname', 'Y tá rửa tay'], ['arrangeId', 'Mã lịch'],
    ],
  },
  {
    file: 'src/app/sap-xep/chi-tiet/Client.tsx',
    endpoint: '/api/OpArrangement/GetApplyInfoByKey',
    vo: [`${INFRA}/ValueObjects/ApplyVO.cs`],
    columns: [
      ['Applyno', 'Số đơn'], ['zyh', 'Số nhập viện'], ['xm', 'Họ tên'], ['xb', 'Giới tính'],
      ['ks', 'Khoa'], ['bq', 'Khu bệnh'], ['ch', 'Số giường'], ['ryrq', 'Ngày nhập viện'],
      ['zd', 'Chẩn đoán'], ['sqzt', 'Trạng thái đơn'], ['ssmcn', 'Phẫu thuật'],
      ['ssdm', 'Mã phẫu thuật'], ['sssj', 'Thời gian mổ'], ['ysgh', 'Mã bác sĩ mổ chính'],
      ['ysxm', 'Bác sĩ mổ chính'], ['mzys', 'Mã bác sĩ gây mê'],
      ['mzysName', 'Tên bác sĩ gây mê'], ['AnesCode', 'Phương pháp gây mê'], ['ssbw', 'Vị trí mổ'],
      ['isgl', 'Cách ly'],
    ],
  },
  {
    file: 'src/app/sap-xep/chi-tiet/Client.tsx',
    endpoint: '/api/OpArrangement/getArrangeIdByApplyId',
    vo: [],
    columns: [['arrangeId', 'Mã lịch']],
  },
];

function declaredColumns(panel: Panel): [string, string][] {
  const src = read(panel.file);
  const at = src.indexOf(`endpoint="${panel.endpoint}"`);
  expect(at, panel.endpoint).toBeGreaterThanOrEqual(0);
  const m = src.slice(at).match(/columns=\{\[([\s\S]*?)\]\}/);
  expect(m, `${panel.endpoint} phải khai columns`).toBeTruthy();
  return [...m![1].matchAll(/\{key:'([^']+)',label:'([^']+)'(?:,format:(?:\w+|\(v\)=>\w+\(v,\w+\)))?(?:,formatEmpty:true)?\}/g)].map(
    (x) => [x[1], x[2]] as [string, string],
  );
}

describe('dot-1346 OR LookupPanel cột tường minh theo VO gốc', () => {
  it.each(PANELS)('$endpoint khai đúng key+nhãn+thứ tự', (panel) => {
    expect(declaredColumns(panel)).toEqual(panel.columns);
  });

  it('mọi key thuộc VO thật, không denied dot-1339, nhãn không fallback', () => {
    for (const panel of PANELS) {
      const props = new Set(panel.vo.flatMap((rel) => [...voProps(rel)]));
      for (const [key, label] of panel.columns) {
        expect(label, key).not.toBe('Trường dữ liệu');
        for (const part of key.split('.')) {
          expect(DENIED.has(part.toLowerCase()), `${panel.endpoint}:${key}`).toBe(false);
          if (props.size > 0) expect(props.has(part), `${panel.endpoint}:${part} ∉ VO`).toBe(true);
        }
      }
    }
    // Panel arrangeId: anonymous type gốc trong controller API.
    expect(
      readRepo('Newtouch.HIS.OR/Newtouch.OR.API/Controllers/OpArrangementController.cs'),
    ).toContain('new { arrangeId =');
  });

  it('OrParity object-mode dùng columns (trước fix bỏ qua, render mọi scalar)', () => {
    const src = read('src/components/OrParity.tsx');
    expect(src).toContain('lookupObjectRows(result as Row, columns, cell)');
  });

  it('lookupObjectRows: đúng thứ tự/nhãn, key chấm lồng, bỏ thừa/null/mảng', () => {
    const rows = lookupObjectRows(
      {
        OrganizeId: 'org-1',
        xm: 'Bệnh nhân',
        zyh: 'ZY1',
        TemplateEntity: { sfmbmc: 'Mẫu A', zt: '1' },
        ss: [{ ssdm: 'x' }],
        empty: '',
        nil: null,
      },
      [
        { key: 'zyh', label: 'Số nhập viện' },
        { key: 'xm', label: 'Họ tên' },
        { key: 'TemplateEntity.sfmbmc', label: 'Tên mẫu' },
        { key: 'ss', label: 'Phẫu thuật phụ' },
        { key: 'empty', label: 'Trống' },
        { key: 'nil', label: 'Null' },
        { key: 'missing.deep', label: 'Thiếu' },
      ],
      (v) => String(v),
    );
    expect(rows).toEqual([
      { field: 'Số nhập viện', value: 'ZY1' },
      { field: 'Họ tên', value: 'Bệnh nhân' },
      { field: 'Tên mẫu', value: 'Mẫu A' },
    ]);
  });
});
