import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseClientsData } from '@/components/ClientsDataPanel';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-3355 vòng 3 web-base-web — mục 13 ma trận review100
 * ClientsData/GetClientsDataJson (BLOCKED-NO-API, caller UI = 0).
 * Gốc Base Web trả {dataItems, topOrganize}: từ điển dùng chung
 * gồm cả vô hiệu + cơ sở cấp cao nhất gồm cả vô hiệu. Nay endpoint
 * thật HOSP.API BaseController.ClientsData_GetClientsDataJson bọc
 * đúng 3 repository gốc, BFF allowlist đọc, caller thật ở /tu-dien;
 * topOrganize chiếu tối thiểu Id/Code/Name/ShortName/zt (không lộ
 * điện thoại/email/địa chỉ/người phụ trách như entity gốc).
 */
const app = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const repo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

const validPayload = {
  dataItems: {
    OrganizeType: { '1': 'Bệnh viện', '2': null },
    EmptyType: {},
  },
  topOrganize: [
    { Id: 'org-1', Code: 'BV01', Name: 'Bệnh viện A', ShortName: 'BVA', zt: '1' },
    { Id: 'org-2', Code: null, Name: null, ShortName: null, zt: '0' },
  ],
};

describe('dot-3355 ClientsData/GetClientsDataJson', () => {
  it('gốc: dataItems từ điển gồm cả vô hiệu + topOrganize cấp cao nhất', () => {
    const ctrl = repo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/ClientsDataController.cs',
    );
    expect(ctrl).toContain('GetClientsDataJson()');
    expect(ctrl).toContain('dataItems = this.GetDataItemList()');
    expect(ctrl).toContain('topOrganize = _sysOrganizeRepository.GetTopOrgList()');
    expect(ctrl).toContain('_sysItemsDetailRepository.GetCommonList()');
    expect(ctrl).toContain('_sysItemsRepository.GetList()');
  });

  it('backend: endpoint thật bọc đúng repository gốc, chiếu tối thiểu cơ sở', () => {
    const api = repo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.ClientsData.cs',
    );
    expect(api).toContain('[HttpPost("ClientsData_GetClientsDataJson")]');
    expect(api).toContain('Svc<ISysItemsDetailRepository>().GetCommonList()');
    expect(api).toContain('Svc<ISysItemsRepository>().GetList()');
    expect(api).toContain('Svc<ISysOrganizeRepository>().GetTopOrgList()');
    expect(api).toContain('return new { dataItems, topOrganize }');
    for (const field of ['org.Id', 'org.Code', 'org.Name', 'org.ShortName', 'org.zt']) {
      expect(api).toContain(field);
    }
    // Không chiếu trường liên hệ/người phụ trách của entity gốc.
    for (const leaked of ['org.TelePhone', 'org.WeChat', 'org.Fax', 'org.Email', 'org.Address', 'org.ManagerCode', 'org.CreatorCode']) {
      expect(api).not.toContain(leaked);
    }
  });

  it('BFF allowlist đọc + caller UI thật ở /tu-dien, màu ocean, tiếng Việt có dấu', () => {
    expect(BASE_READ_ACTIONS['ClientsData_GetClientsDataJson']).toBe('any');
    expect(BASE_WRITE_ACTIONS).not.toHaveProperty('ClientsData_GetClientsDataJson');
    const page = app('src/app/tu-dien/page.tsx');
    expect(page).toContain("import { ClientsDataPanel } from '@/components/ClientsDataPanel'");
    expect(page).toContain('<ClientsDataPanel />');
    const panel = app('src/components/ClientsDataPanel.tsx');
    expect(panel).toContain('/api/base?action=ClientsData_GetClientsDataJson');
    expect(panel).toContain('Dữ liệu khởi tạo phía máy khách');
    expect(panel).toContain('Cơ sở cấp cao nhất');
    expect(panel).toContain('Từ điển dùng chung');
    // Vòng 36 S1: panel mẫu 3 trắng/xám, một xanh #003087, không gradient.
    expect(panel).not.toContain('gradient');
    expect(panel).toContain('rounded-sm border border-[#d8dde0] bg-white shadow-none');
    expect(panel).toContain('border-b border-[#d8dde0] bg-white'); // vòng 66 S2: dải tiêu đề trắng, bỏ nền xám cũ
    expect(panel).not.toContain('border-b border-[#d8dde0] bg-[#f0f4f5]');
    expect(panel).not.toContain('#073B5C');
    expect(panel).toContain('bg-white');
  });

  it('parser: payload đúng spec và rỗng thật giữ nguyên', () => {
    expect(parseClientsData(validPayload, 1)).toEqual(validPayload);
    expect(parseClientsData({ dataItems: {}, topOrganize: [] }, 1)).toEqual({
      dataItems: {},
      topOrganize: [],
    });
  });

  it('parser fail-closed: lệch spec/trường lạ không thành rỗng giả', () => {
    expect(parseClientsData(null, 1)).toBeNull();
    expect(parseClientsData([], 1)).toBeNull();
    expect(parseClientsData(validPayload, 0)).toBeNull();
    expect(parseClientsData(validPayload, undefined)).toBeNull();
    expect(parseClientsData({ dataItems: {} }, 1)).toBeNull();
    expect(parseClientsData({ ...validPayload, token: 'x' }, 1)).toBeNull();
    expect(parseClientsData({ dataItems: [], topOrganize: [] }, 1)).toBeNull();
    expect(parseClientsData({ dataItems: { T: [] }, topOrganize: [] }, 1)).toBeNull();
    expect(parseClientsData({ dataItems: { '': { a: 'A' } }, topOrganize: [] }, 1)).toBeNull();
    expect(parseClientsData({ dataItems: { T: { a: 1 } }, topOrganize: [] }, 1)).toBeNull();
    expect(
      parseClientsData(
        { dataItems: JSON.parse('{"__proto__":{"a":"A"}}'), topOrganize: [] },
        1,
      ),
    ).toBeNull();
    expect(parseClientsData({ dataItems: {}, topOrganize: {} }, 1)).toBeNull();
    expect(
      parseClientsData(
        {
          dataItems: {},
          topOrganize: [
            { Id: 'org-1', Code: 'BV01', Name: 'Bệnh viện A', ShortName: null, zt: '1', TelePhone: '0900' },
          ],
        },
        1,
      ),
    ).toBeNull();
    expect(
      parseClientsData(
        {
          dataItems: {},
          topOrganize: [
            { Id: 'org-1', Code: null, Name: null, ShortName: null, zt: '1' },
            { Id: 'org-1', Code: null, Name: null, ShortName: null, zt: '0' },
          ],
        },
        1,
      ),
    ).toBeNull();
    expect(
      parseClientsData(
        { dataItems: {}, topOrganize: [{ Id: ' ', Code: null, Name: null, ShortName: null, zt: null }] },
        1,
      ),
    ).toBeNull();
    expect(
      parseClientsData(
        { dataItems: {}, topOrganize: [{ Id: 'org-1', Code: 1, Name: null, ShortName: null, zt: null }] },
        1,
      ),
    ).toBeNull();
  });
});
