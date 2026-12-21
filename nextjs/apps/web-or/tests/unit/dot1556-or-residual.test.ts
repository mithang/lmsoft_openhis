import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  extractCqfsItems,
  extractItemDetailsItems,
  itemDictionaryLabel,
  itemNameMap,
  parseItemDictionaryResponse,
} from '@/lib/cyfs-dictionary';
import { formulationUsageNamesText } from '@/lib/drug-usage-dict';
import { lookupObjectRows, plainCellText } from '@/lib/or-lookup';

/**
 * dot-1556 OR residual chắc chắn gốc (stacked dot-1551): rà các residual
 * dot-1542/dot-1551 để lại, chỉ sửa khi chứng minh được từ gốc.
 * - lxrgx: MÃ dictionary SysItem Type='RelativeType' (Sett
 *   inpatientRegister #lxrgx bindSelect itemDetails.getItems(
 *   'RelativeType') value=Code/text=Name; CIS Treatment join
 *   CateCode='RelativeType' Code=gh.lxrgx; zy_brxxk.lxrgx copy từ
 *   contPerRel — mã, contPerRelValue là tên) -> join Name thật qua cùng
 *   GetItemDetailsList như cqfs dot-1418, BFF /api/dictionary/relative-type
 *   org session. Chưa tải/lỗi -> mã gốc; lạ -> Mã X chưa xác minh; rỗng —.
 * - shbq: text TỰ DO gốc (PostoperativeReg input type=text, repo Len 200)
 *   -> giữ thô, không map enum/dictionary; test khóa chống map bừa sau này.
 * - staff: StaffClient text() cục bộ lọt toàn khoảng trắng (dot-1551 sót
 *   trang nhân viên) -> plainCellText chung.
 * - join Name cách dùng: yfNames join cũ lọt tên ''/khoảng trắng thành
 *   đoạn trắng -> formulationUsageNamesText fallback mã, rỗng hẳn '—'.
 * Chỉ hiển thị; payload/filter/key không đổi, không or-api.ts/Shell/backend.
 * Residual để lại (không chắc/không an toàn 1 vòng): staff/ssdm floating
 * selector gốc (cặp mã+tên đồng bộ, cần component + shape live riêng),
 * cột mã bq/ks/oproom join Name (bq semantics khác theo endpoint: nơi
 * bqmc tên, nơi mã thô — join FE toàn cục sẽ sai).
 * Tên trong fixture cố ý khác dữ liệu thật để chứng minh nhãn lấy từ
 * dictionary truyền vào, không map cứng.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const GROUPS = [
  { type: 'cqfs', items: [{ name: 'Tên cqfs không lấy', code: '1', zt: '1' }] },
  {
    type: 'RelativeType',
    items: [
      { name: 'Quan hệ DB mã một', code: '1', zt: '1' },
      { name: 'Quan hệ DB mã hai', code: 2, zt: '1' },
      { name: 'Trùng mã bị bỏ', code: '1', zt: '1' },
      { name: '', code: '3', zt: '1' },
      null,
    ],
  },
  { type: 'RelativeType ', items: [{ name: 'Type thừa khoảng trắng', code: '9', zt: '1' }] },
];

describe('dot-1556 OR residual chắc chắn gốc', () => {
  it('lxrgx extract: chỉ Type RelativeType, cqfs wrapper không đổi', () => {
    expect(extractItemDetailsItems(GROUPS, 'RelativeType')).toEqual([
      { code: '1', name: 'Quan hệ DB mã một' },
      { code: '2', name: 'Quan hệ DB mã hai' },
    ]);
    expect(extractCqfsItems(GROUPS)).toEqual([{ code: '1', name: 'Tên cqfs không lấy' }]);
    expect(extractItemDetailsItems(null, 'RelativeType')).toEqual([]);
    expect(extractItemDetailsItems(GROUPS, 'KhongCo')).toEqual([]);
  });

  it('lxrgx label: Name thật / lạ giữ mã / lỗi tải mã gốc / rỗng —', () => {
    const names = itemNameMap(extractItemDetailsItems(GROUPS, 'RelativeType'));
    expect(itemDictionaryLabel('1', names)).toBe('Quan hệ DB mã một');
    expect(itemDictionaryLabel(2, names)).toBe('Quan hệ DB mã hai');
    expect(itemDictionaryLabel(' 1 ', names)).toBe('Quan hệ DB mã một');
    expect(itemDictionaryLabel('7', names)).toBe('Mã 7 (chưa xác minh ý nghĩa)');
    expect(itemDictionaryLabel('1', null)).toBe('1');
    expect(itemDictionaryLabel('1', undefined)).toBe('1');
    expect(itemDictionaryLabel('', names)).toBe('—');
    expect(itemDictionaryLabel('   ', names)).toBe('—');
    expect(itemDictionaryLabel(null, null)).toBe('—');
    // Dictionary rỗng thật (đã tải, không seed) vẫn giữ mã, không bịa tên.
    expect(itemDictionaryLabel('1', itemNameMap([]))).toBe('Mã 1 (chưa xác minh ý nghĩa)');
  });

  it('parse response BFF relative-type: ok đúng shape mới nhận, sai -> null', () => {
    const map = parseItemDictionaryResponse({ ok: true, data: [{ code: '1', name: 'Quan hệ DB' }] });
    expect(map?.get('1')).toBe('Quan hệ DB');
    expect(parseItemDictionaryResponse({ ok: true, data: [] })?.size).toBe(0);
    expect(parseItemDictionaryResponse({ ok: false, error: 'x' })).toBeNull();
    expect(parseItemDictionaryResponse({ ok: true, data: [{ code: '1' }] })).toBeNull();
    expect(parseItemDictionaryResponse(null)).toBeNull();
  });

  it('panel Pat object-mode: lxrgx hiện Name, rỗng bỏ dòng như cũ', () => {
    const names = itemNameMap([{ code: '1', name: 'Quan hệ DB mã một' }]);
    const cols = [
      { key: 'lxr', label: 'Người liên hệ' },
      { key: 'lxrgx', label: 'Quan hệ người liên hệ', format: (v: unknown) => itemDictionaryLabel(v, names) },
    ];
    const fmt = (v: unknown) => String(v);
    expect(lookupObjectRows({ lxr: 'Nguyen Van A', lxrgx: '1' }, cols, fmt)).toEqual([
      { field: 'Người liên hệ', value: 'Nguyen Van A' },
      { field: 'Quan hệ người liên hệ', value: 'Quan hệ DB mã một' },
    ]);
    expect(lookupObjectRows({ lxr: 'Nguyen Van A', lxrgx: '   ' }, cols, fmt)).toEqual([
      { field: 'Người liên hệ', value: 'Nguyen Van A' },
    ]);
  });

  it('provenance gốc lxrgx là mã RelativeType, shbq là text tự do', () => {
    const sett = readRepo('Newtouch.Sett.Web/Areas/PatientManage/Views/HospiterRes/inpatientRegister.cshtml');
    expect(sett).toContain('$("#lxrgx").newtouchBindSelect({');
    expect(sett).toContain("$.itemDetails.getItems('RelativeType')");
    expect(sett).toContain("'<option value=\"' + this.Code + '\">' + this.Name + '</option>'");
    const treatment = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/TreatmentDmnService.cs',
    );
    expect(treatment).toContain('citem.Code = gh.lxrgx');
    expect(treatment).toContain("citem.CateCode = 'RelativeType'");
    const entry = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/Inpatient/EntryRegistrationDmnService.cs',
    );
    expect(entry).toContain('lxrgx = patInfoRes.contPerRel,');
    const dto = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/Domain/DTO/InputDto/Inpatient/InPatientQueryDto.cs',
    );
    expect(dto).toContain('public string contPerRel { get; set; }');
    expect(dto).toContain('public string contPerRelValue { get; set; }');
    const orPat = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs');
    expect(orPat).toContain('[lxr],[lxrgx],[lxrdh]');

    const postop = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpRegister/PostoperativeReg.cshtml',
    );
    expect(postop).toContain('<input id="shbq" type="text" class="form-control" />');
    const repo = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ORRegistrationRepo.cs');
    expect(repo).toContain('Len(entity.shbq, 200, "Tình trạng bệnh")');
    // Cột shbq Next.js giữ thô: không format enum/dictionary.
    const sauMo = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    expect(sauMo).toContain("{key:'shbq',label:'Tình trạng bệnh'}");
  });

  it('BFF relative-type: session + org session, không demo fallback', () => {
    const route = read('src/app/api/dictionary/relative-type/route.ts');
    expect(route).toContain('getSession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(route).toContain('operator.topOrganizeId?.trim()'); // dot-1750 trim-pick
    expect(route).not.toContain('operator.topOrganizeId ?? operator.organizeId');
    expect(route).toContain('status: 401');
    expect(route).toContain('status: 502');
    expect(route).not.toContain('DEMO');
    expect(route).not.toContain('searchParams');
    const baseapi = read('src/lib/baseapi.ts');
    const fn = baseapi.slice(baseapi.indexOf('export async function getRelativeTypeDictionary'));
    expect(fn).toContain("extractItemDetailsItems(groups, 'RelativeType')"); // dot-2275 fail-closed Data=null
    expect(fn).toContain("'/api/system/GetItemDetailsList'");
    expect(fn).not.toContain('SVC_DEMO_ORGANIZE_ID');
  });

  it('FE nối format lxrgx, payload GetPatInfo không đổi', () => {
    const client = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(client).toContain("fetch('/api/dictionary/relative-type')");
    expect(client).toContain('parseItemDictionaryResponse(json)');
    expect(client).toContain('const lxrgxFormat = (value: unknown) => itemDictionaryLabel(value, relativeTypeNames);');
    expect(client).toContain("{key:'lxrgx',label:'Quan hệ người liên hệ',format:lxrgxFormat}");
    expect(client).toContain('buildParams={(v) => ({ zyh: v.zyh })}');
  });

  it('staff text rỗng -> —, giá trị thật nguyên văn', () => {
    expect(plainCellText('   ')).toBe('—');
    expect(plainCellText('')).toBe('—');
    expect(plainCellText(null)).toBe('—');
    expect(plainCellText('Nguyen Van A')).toBe('Nguyen Van A');
    expect(plainCellText(' 00123 ')).toBe(' 00123 ');
    const staff = read('src/app/nhan-vien/StaffClient.tsx');
    expect(staff).toContain('return plainCellText(v);');
    expect(staff).not.toContain("v === ''");
  });

  it('join tên cách dùng: tên rỗng fallback mã, rỗng hẳn -> —', () => {
    expect(formulationUsageNamesText(['Uong', null, '', '   '], ['1', '2', '3', '4']))
      .toBe('Uong, 2, 3, 4');
    expect(formulationUsageNamesText(['Sac truoc', 'Cho vao sau'], ['601', '602']))
      .toBe('Sac truoc, Cho vao sau');
    expect(formulationUsageNamesText([], [])).toBe('—');
    expect(formulationUsageNamesText([null, ''], ['', '  '])).toBe('—');
    expect(formulationUsageNamesText([' Uong '], ['1'])).toBe(' Uong ');
    const dict = read('src/components/DrugUsageDictionary.tsx');
    expect(dict).toContain('formulationUsageNamesText(r.yfNames, r.yfCodes)');
    expect(dict).not.toContain("n ?? r.yfCodes[i] ?? ''");
  });
});
