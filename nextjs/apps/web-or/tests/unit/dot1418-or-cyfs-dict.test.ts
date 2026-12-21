import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  cqfsNameMap,
  cyfsLabel,
  extractCqfsItems,
  parseCqfsResponse,
} from '@/lib/cyfs-dictionary';
import { lookupObjectRows } from '@/lib/or-lookup';

/**
 * dot-1418 (residual dot-1403): cyfs join dictionary SysItem Type='cqfs'
 * thật qua BFF GET /api/dictionary/cqfs -> BaseAPI
 * POST api/system/GetItemDetailsList theo org session. Không hardcode
 * option cũ đã comment ở CIS OutAreaForm, không seed, không backend mới
 * (endpoint gốc đã có: SystemController -> SysConfigDmnService zt='1',
 * OrganizeId in {'*', orgId}). Lạ giữ mã chưa xác minh, lỗi tải hiện mã
 * gốc, payload GetPatInfo {zyh} không đổi.
 * Tên trong fixture cố ý KHÁC option cũ để chứng minh nhãn lấy từ
 * dictionary truyền vào, không phải map cứng trong code.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const GROUPS = [
  { type: 'OrganizeType', items: [{ name: 'Loại khác', code: '2', zt: '1' }] },
  {
    type: 'cqfs',
    items: [
      { name: 'Tên DB cho mã hai', code: '2', zt: '1' },
      { name: 'Tên DB cho mã bảy', code: 7, zt: '1' },
      { name: 'Trùng mã bị bỏ', code: '2', zt: '1' },
      { name: '', code: '8', zt: '1' },
      { name: 'Thiếu mã', code: ' ', zt: '1' },
      null,
    ],
  },
  { type: 'cqfs ', items: [{ name: 'Type thừa khoảng trắng', code: '9', zt: '1' }] },
];

describe('dot-1418 OR cyfs dictionary cqfs thật', () => {
  it('extract: chỉ Type cqfs, bỏ trùng/thiếu, số thành chuỗi', () => {
    expect(extractCqfsItems(GROUPS)).toEqual([
      { code: '2', name: 'Tên DB cho mã hai' },
      { code: '7', name: 'Tên DB cho mã bảy' },
    ]);
    // PascalCase gốc .NET (Type/Items/Code/Name) cũng đọc được.
    expect(
      extractCqfsItems([{ Type: 'cqfs', Items: [{ Code: '5', Name: 'Tên Pascal', zt: '1' }] }]),
    ).toEqual([{ code: '5', name: 'Tên Pascal' }]);
    expect(extractCqfsItems(null)).toEqual([]);
    expect(extractCqfsItems([{ type: 'khac', items: [] }])).toEqual([]);
    expect(extractCqfsItems('cqfs')).toEqual([]);
  });

  it('cyfsLabel: Name thật / lạ giữ mã / lỗi tải mã gốc / rỗng', () => {
    const names = cqfsNameMap(extractCqfsItems(GROUPS));
    expect(cyfsLabel('2', names)).toBe('Tên DB cho mã hai');
    expect(cyfsLabel(7, names)).toBe('Tên DB cho mã bảy');
    expect(cyfsLabel(' 2 ', names)).toBe('Tên DB cho mã hai');
    expect(cyfsLabel('3', names)).toBe('Mã 3 (chưa xác minh ý nghĩa)');
    // Chưa tải/lỗi tải: mã gốc nguyên văn, không gắn nhãn bịa/chưa xác minh.
    expect(cyfsLabel('2', null)).toBe('2');
    expect(cyfsLabel(2, undefined)).toBe('2');
    expect(cyfsLabel('', names)).toBe('—'); // dot-1424
    expect(cyfsLabel(null, null)).toBe('—'); // dot-1424
    // Dictionary rỗng thật (đã tải, không có cqfs): mọi mã đều lạ.
    expect(cyfsLabel('2', cqfsNameMap([]))).toBe('Mã 2 (chưa xác minh ý nghĩa)');
  });

  it('parseCqfsResponse: ok đúng shape mới nhận, sai -> null (mã gốc)', () => {
    const map = parseCqfsResponse({ ok: true, data: [{ code: '2', name: 'Tên DB' }] });
    expect(map?.get('2')).toBe('Tên DB');
    expect(parseCqfsResponse({ ok: true, data: [] })?.size).toBe(0);
    expect(parseCqfsResponse({ ok: false, error: 'x' })).toBeNull();
    expect(parseCqfsResponse({ ok: true, data: [{ code: '2' }] })).toBeNull();
    expect(parseCqfsResponse(null)).toBeNull();
    expect(parseCqfsResponse('<html>')).toBeNull();
  });

  it('lookupObjectRows: cột cyfs format theo dictionary, cột khác nguyên', () => {
    const names = cqfsNameMap([{ code: '2', name: 'Tên DB cho mã hai' }]);
    const rows = lookupObjectRows(
      { cyfs: '2', xm: 'BN' },
      [
        { key: 'xm', label: 'Họ tên' },
        { key: 'cyfs', label: 'Phương thức ra khu', format: (v) => cyfsLabel(v, names) },
      ],
      (v) => String(v),
    );
    expect(rows).toEqual([
      { field: 'Họ tên', value: 'BN' },
      { field: 'Phương thức ra khu', value: 'Tên DB cho mã hai' },
    ]);
  });

  it('nguồn gốc: OutAreaForm cqfs + BaseAPI GetItemDetailsList org/zt', () => {
    const outArea = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Web/Areas/NurseManage/Views/WardMaintenance/OutAreaForm.cshtml',
    );
    expect(outArea).toContain('value.Type === "cqfs"');
    expect(outArea).toContain("val.Code + '\">' + val.Name");
    const controller = readRepo('Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/SystemController.cs');
    expect(controller).toContain('[Route("GetItemDetailsList")]');
    expect(controller).toContain('_sysConfigDmn.GetItemDetailsList(request.OrganizeId)');
    const svc = readRepo(
      'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/SysManage/SysConfigDmnService.cs',
    );
    expect(svc).toContain('List<string> org = new List<string> { "*", orgId };');
    expect(svc).toContain('p.zt == "1" && org.Contains(p.OrganizeId)');
    expect(svc).toContain('Type = k.Code');
  });

  it('BFF: session + org session, không demo fallback, chỉ nhóm cqfs', () => {
    const route = read('src/app/api/dictionary/cqfs/route.ts');
    expect(route).toContain('getSession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(route).toContain('operator.topOrganizeId?.trim()'); // dot-1750 trim-pick
    expect(route).not.toContain('operator.topOrganizeId ?? operator.organizeId');
    expect(route).toContain('status: 401');
    expect(route).toContain('status: 502');
    expect(route).not.toContain('DEMO');
    expect(route).not.toContain('searchParams');
    const baseapi = read('src/lib/baseapi.ts');
    const fn = baseapi.slice(baseapi.indexOf('export async function getCqfsDictionary'));
    expect(fn).toContain("'/api/system/GetItemDetailsList'");
    expect(fn).toContain("{ AppId: 'His.NextJS', OrganizeId: org, Timestamp: formatDotNetTimestamp() }");
    expect(fn).toContain('extractCqfsItems(groups)'); // dot-2275: Data=null+SUCCESS lech spec, fail-closed
    expect(fn).not.toContain('SVC_DEMO_ORGANIZE_ID');
  });

  it('FE nối format cyfs, lỗi tải mã gốc, payload không đổi, không hardcode', () => {
    const client = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(client).toContain("fetch('/api/dictionary/cqfs')");
    expect(client).toContain('parseCqfsResponse(json)');
    expect(client).toContain('const cyfsFormat = (value: unknown) => cyfsLabel(value, cqfsNames);');
    expect(client).toContain("{key:'cyfs',label:'Phương thức ra khu',format:cyfsFormat}");
    expect(client).toContain('buildParams={(v) => ({ zyh: v.zyh })}');
    // Option cũ đã comment không được hardcode lại ở bất kỳ tầng nào mới.
    for (const src of [
      client,
      read('src/lib/cyfs-dictionary.ts'),
      read('src/app/api/dictionary/cqfs/route.ts'),
    ]) {
      for (const old of ['khỏi bệnh', 'tốtchuyển', 'tốt chuyển', 'chuyểnviện', 'Tử vong']) {
        expect(src).not.toContain(old);
      }
    }
  });
});
