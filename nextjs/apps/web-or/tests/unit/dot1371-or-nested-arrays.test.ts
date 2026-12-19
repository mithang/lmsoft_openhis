import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lookupNestedRows, lookupObjectRows } from '@/lib/or-lookup';

/**
 * dot-1371 (residual dot-1346/1352): mảng lồng LookupPanel OR bị nuốt —
 * đối chiếu VO/SQL backend + view gốc .NET:
 * - RegistrationListVO.ss / ApplyVO.ss = List<ORApplyInfoExpandEntity>
 *   (OR_ApplyInfo_Expand, getApplyExtendByApplyno order by px; px=1 mổ
 *   chính, còn lại kèm theo). Gốc ArrangementDetail/ApplyCard hiện từng
 *   dòng ssmc (+ssdm hidden). Nay nestedSections 'Danh sách phẫu thuật'
 *   whitelist px/ssmc/ssdm — OrganizeId/Id/Applyno/zyh/zt/audit không lọt.
 * - SysChargeTemplateInfoVM.SysList = IList<SysChargeItemTemplateVO>
 *   (GetChargeTemplateChargeItemList). Gốc ChargeTemplate_EditForm grid
 *   'Hạng mục thu phí phẫu thuật' hiện sfxmmc/dw/sl (+sfxmCode hidden key,
 *   sfdlmc/bw: sfdlmc không select trong SQL, bw không có property VO nên
 *   mapper bỏ — không khai cột rỗng/bịa). Nay whitelist
 *   sfxmCode/sfxmmc/dw/sl (mã hạng mục như grid kề bên ở mau-phi).
 * - OpApplySubmitDTO.ssdm/ssmcn string[] (GetOpApplybyApplyNo): ssdm = mã
 *   MỌI phẫu thuật expand (hoặc [mã chính] khi không có expand), ssmcn =
 *   [tên phẫu thuật chính] duy nhất (dòng expand-name bị comment, entity
 *   cũng không có ssmcn) — không ghép cặp theo index. Nay cột chính
 *   'Phẫu thuật chính'/'Mã phẫu thuật' nối mảng scalar; trước đây panel
 *   lich-mo/chi-tiet không hiện phẫu thuật nào.
 * Payload/edit/delete key không đổi; stripSensitive BFF vẫn đệ quy.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';

const DENIED = new Set([
  'organizeid', 'toporganizeid', 'birth', 'csrq', 'lxrdh',
  'sfzh', 'sfz', 'sfzhm', 'cardno', 'zjh',
  // kỹ thuật/audit của phần tử mảng lồng
  'id', 'applyno', 'zyh', 'zt', 'createtime', 'creatorcode',
  'lastmodifytime', 'lastmodifiercode', 'py', 'sfxmid',
]);

function voProps(rel: string): Set<string> {
  return new Set(
    [...readRepo(rel).matchAll(/public\s+[\w<>\[\]?]+\s+(\w+)\s*\{/g)].map((m) => m[1]),
  );
}

interface NestedDecl {
  file: string;
  endpoint: string;
  sectionKey: string;
  title: string;
  elementVo: string;
  columns: [string, string][];
}

const SS_COLUMNS: [string, string][] = [
  ['px', 'Thứ tự'], ['ssmc', 'Tên phẫu thuật'], ['ssdm', 'Mã phẫu thuật'],
];
const NESTED: NestedDecl[] = [
  {
    file: 'src/app/ca-mo/dang-ky-sau-mo/Client.tsx',
    endpoint: '/api/OpRegister/getRegistrationInfo',
    sectionKey: 'ss', title: 'Danh sách phẫu thuật',
    elementVo: `${INFRA}/Entity/ORApplyInfoExpandEntity.cs`, columns: SS_COLUMNS,
  },
  {
    file: 'src/app/sap-xep/chi-tiet/Client.tsx',
    endpoint: '/api/OpArrangement/GetApplyInfoByKey',
    sectionKey: 'ss', title: 'Danh sách phẫu thuật',
    elementVo: `${INFRA}/Entity/ORApplyInfoExpandEntity.cs`, columns: SS_COLUMNS,
  },
  {
    file: 'src/app/mau-phi/Client.tsx',
    endpoint: '/api/SysChargeTemplate/ChargeTemplate_EditForm_Data',
    sectionKey: 'SysList', title: 'Hạng mục thu phí phẫu thuật',
    elementVo: `${INFRA}/ValueObjects/SysChargeItemTemplateVO.cs`,
    columns: [
      ['sfxmCode', 'Mã hạng mục'], ['sfxmmc', 'Tên hạng mục thu phí'],
      ['dw', 'Đơn vị'], ['sl', 'Số lượng'],
      // dot-1384: bw (VO bổ sung property) + sfdlmc (SQL join V_S_xt_sfdl)
      ['bw', 'Vị trí'], ['sfdlmc', 'Nhóm thu phí lớn'],
    ],
  },
];

function declaredNested(decl: NestedDecl) {
  const src = read(decl.file);
  const at = src.indexOf(`endpoint="${decl.endpoint}"`);
  expect(at, decl.endpoint).toBeGreaterThanOrEqual(0);
  const m = src.slice(at).match(
    /nestedSections=\{\[\{key:'([^']+)',title:'([^']+)',columns:\[([\s\S]*?)\]\}\]\}/,
  );
  expect(m, `${decl.endpoint} phải khai nestedSections`).toBeTruthy();
  return {
    sectionKey: m![1],
    title: m![2],
    columns: [...m![3].matchAll(/\{key:'([^']+)',label:'([^']+)'\}/g)].map(
      (x) => [x[1], x[2]] as [string, string],
    ),
  };
}

describe('dot-1371 OR LookupPanel mảng lồng ss/SysList/ssdm/ssmcn', () => {
  it.each(NESTED)('$endpoint khai nestedSections $sectionKey đúng whitelist', (decl) => {
    expect(declaredNested(decl)).toEqual({
      sectionKey: decl.sectionKey, title: decl.title, columns: decl.columns,
    });
    const props = voProps(decl.elementVo);
    for (const [key, label] of decl.columns) {
      expect(props.has(key), `${key} ∉ ${decl.elementVo}`).toBe(true);
      expect(DENIED.has(key.toLowerCase()), key).toBe(false);
      expect(label).not.toBe('Trường dữ liệu');
    }
  });

  it('backend populate thật: ss/SysList/ssdm/ssmcn + SQL select cột đã khai', () => {
    expect(readRepo('Newtouch.HIS.OR/Newtouch.OR.API/Controllers/OpRegisterController.cs'))
      .toContain('result.ss = _expandRepo.getApplyExtendByApplyno');
    expect(readRepo('Newtouch.HIS.OR/Newtouch.OR.API/Controllers/OpArrangementController.cs'))
      .toContain('applyVO.ss = _expandRepo.getApplyExtendByApplyno');
    const expandRepo = readRepo(`${INFRA}/ORApplyInfoExpandRepo.cs`);
    for (const col of ['[ssmc]', '[ssdm]', '[px]']) expect(expandRepo).toContain(col);
    expect(expandRepo).toContain('order by px');

    const chargeSvc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    expect(chargeSvc).toContain('SysList = GetChargeTemplateChargeItemList');
    const listSql = chargeSvc.slice(chargeSvc.indexOf('GetChargeTemplateChargeItemList'));
    for (const col of ['b.sfxmCode', 'b.sfxmmc', 'b.dw', 'a.sl']) {
      expect(listSql, col).toContain(col);
    }
    // dot-1384 đã chốt residual: sfdlmc select qua join, bw có property VO.
    expect(listSql).toContain('sfdl.dlmc sfdlmc');
    expect(voProps(`${INFRA}/ValueObjects/SysChargeItemTemplateVO.cs`).has('bw')).toBe(true);

    const applySvc = readRepo(`${INFRA}/OPApplyDmnService.cs`);
    expect(applySvc).toContain('applyInfo.ssdm = ssEty.Select(p => p.ssdm).ToArray()');
    expect(applySvc).toContain('applyInfo.ssmcn = new string[] { ety.ssmcn }');
    // dot-1384: tên mọi expand populate từ ssmc → nhãn 'Tên phẫu thuật'.
    expect(applySvc).toContain('applyInfo.ssmcn = ssEty.Select(p => p.ssmc).ToArray()');
    expect(applySvc).not.toContain('//applyInfo.ssmcn = ssEty.Select');
  });

  it('OrParity render nestedSections qua lookupNestedRows', () => {
    const src = read('src/components/OrParity.tsx');
    expect(src).toContain('lookupNestedRows(result as Row, section)');
    expect(src).toContain('nestedSections');
  });

  it('lookupNestedRows: whitelist scalar, bỏ kỹ thuật/audit/rỗng/không-mảng', () => {
    const section = {
      key: 'ss', title: 'Danh sách phẫu thuật',
      columns: SS_COLUMNS.map(([key, label]) => ({ key, label })),
    };
    expect(lookupNestedRows({
      ss: [
        { OrganizeId: 'org', Id: 'id1', Applyno: 'A1', zyh: 'ZY1', px: 1, ssmc: 'Mổ chính', ssdm: 'SS1', zt: '1', CreatorCode: 'u1' },
        { px: 2, ssmc: 'Mổ kèm', ssdm: 'SS2' },
        { OrganizeId: 'org', Id: 'id3' },
        'rác', null,
      ],
    }, section)).toEqual([
      { px: 1, ssmc: 'Mổ chính', ssdm: 'SS1' },
      { px: 2, ssmc: 'Mổ kèm', ssdm: 'SS2' },
    ]);
    expect(lookupNestedRows({}, section)).toEqual([]);
    expect(lookupNestedRows({ ss: 'SS1' }, section)).toEqual([]);
    expect(lookupNestedRows({ ss: [] }, section)).toEqual([]);
  });

  it('lookupObjectRows: nối mảng scalar ssdm/ssmcn, mảng object vẫn bỏ (không JSON thô)', () => {
    const rows = lookupObjectRows(
      {
        ssmcn: ['Cắt ruột thừa'],
        ssdm: ['SS1', 'SS2', '', null],
        ss: [{ ssmc: 'Mổ chính' }],
        SysList: [{ sfxmmc: 'Hạng mục' }],
        emptyArr: [],
      },
      [
        { key: 'ssmcn', label: 'Tên phẫu thuật' },
        { key: 'ssdm', label: 'Mã phẫu thuật' },
        { key: 'ss', label: 'Danh sách phẫu thuật' },
        { key: 'SysList', label: 'Hạng mục' },
        { key: 'emptyArr', label: 'Rỗng' },
      ],
      (v) => String(v),
    );
    expect(rows).toEqual([
      { field: 'Tên phẫu thuật', value: 'Cắt ruột thừa' },
      { field: 'Mã phẫu thuật', value: 'SS1, SS2' },
    ]);
  });
});
