// dot-1494: BaseHosp bao-cao audit ReportId/prompt dot-1449 vs goc
// ReportManagement/Index.cshtml + ReportManagementController.cs +
// HOSP.API BaseController.Sys2.cs:
// - Goc: ReportON(ismx) gui {ReportId:ismx, ReportStatus:"1"} khi
//   isty=='0'; ReportStop(ismx) gui {ReportId:ismx, ReportStatus:"0"}
//   khi isty!='0'; chi dong chi tiet (parentId!=null, ismx!='0').
//   Khong prompt. Backend doc P(r,"ReportId")+P(r,"ReportStatus").
//   dot-1449 dung ReportId=ismx nhung prompt bat nguoi dung go 0/1
//   tren moi dong -> dot-1494 bo prompt, 2 nut co dinh + showWhen.
// - Chay bao cao goc: chon dong chi tiet -> GetReportMXData
//   {ReportId:ismx} -> iframe src=ReportUrl (config) +
//   postMessage(data, iframeurl); Thiet ke: ReportUrl+design/kyedit/...
//   ReportUrl khong co trong HOSP.Web appsettings lan Next/BFF
//   allowlist -> BLOCKED explicit qua note, khong nut gia, khong GUID.
// - Ma noi bo ismx/isty/parentId an khoi luoi nhu goc hidden:true.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { rowActionVisible, type BaseRowAction } from '../../src/components/BaseCrudClient';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const page = readFileSync(join(appRoot, 'src/app/he-thong/bao-cao/page.tsx'), 'utf8');
const client = readFileSync(join(appRoot, 'src/components/BaseCrudClient.tsx'), 'utf8');

const bat: BaseRowAction = {
  label: 'Bật báo cáo',
  action: 'ReportManagement_ReportStopOrON',
  params: { ReportId: 'ismx', ReportStatus: '=1' },
  showWhen: [
    { field: 'ismx', notEquals: '0' },
    { field: 'ismx', notEquals: '' },
    { field: 'parentId', notEquals: '' },
    { field: 'isty', equals: '0' },
  ],
};
const voHieu: BaseRowAction = {
  ...bat,
  label: 'Vô hiệu báo cáo',
  params: { ReportId: 'ismx', ReportStatus: '=0' },
  showWhen: [
    { field: 'ismx', notEquals: '0' },
    { field: 'ismx', notEquals: '' },
    { field: 'parentId', notEquals: '' },
    { field: 'isty', notEquals: '0' },
  ],
};

describe('dot-1494 bao-cao Bat/Vo hieu dung goc, khong prompt', () => {
  it('trang: 2 nut co dinh ReportStatus =1/=0, ReportId tu ismx, khong promptField', () => {
    expect(page).toContain(
      "label: 'Bật báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx', ReportStatus: '=1' }",
    );
    expect(page).toContain(
      "label: 'Vô hiệu báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx', ReportStatus: '=0' }",
    );
    expect(page).not.toContain('promptField');
    expect(page).not.toContain('Bật/tắt báo cáo');
  });

  it('showWhen: chi dong chi tiet, Bat khi isty=0, Vo hieu khi isty khac 0', () => {
    const detailOff = { ismx: '6', parentId: '3', isty: '0' };
    const detailOn = { ismx: '6', parentId: '3', isty: '1' };
    const main = { ismx: '0', parentId: null, isty: '0' };
    const parent = { ismx: '0', parentId: '3', isty: '1' };
    expect(rowActionVisible(bat, detailOff)).toBe(true);
    expect(rowActionVisible(voHieu, detailOff)).toBe(false);
    expect(rowActionVisible(bat, detailOn)).toBe(false);
    expect(rowActionVisible(voHieu, detailOn)).toBe(true);
    expect(rowActionVisible(bat, main)).toBe(false);
    expect(rowActionVisible(voHieu, main)).toBe(false);
    expect(rowActionVisible(bat, parent)).toBe(false);
    expect(rowActionVisible(voHieu, parent)).toBe(false);
    // khong khai showWhen = hien moi dong nhu cu
    expect(rowActionVisible({ label: 'x', action: 'y' }, main)).toBe(true);
  });

  it('client: loc nut theo showWhen + chan POST khi an', () => {
    expect(client).toContain('.filter((a) => rowActionVisible(a, row))');
    expect(client).toContain('if (row && !rowActionVisible(a, row)) return;');
  });

  it('chay/thiet ke bao cao BLOCKED explicit: note ReportUrl, khong nut gia/GUID', () => {
    expect(page).toContain('Chạy/thiết kế báo cáo chưa mở ở cổng mới');
    expect(page).toContain('cấu hình ReportUrl');
    expect(page).not.toContain('kyedit');
    expect(page).not.toContain('postMessage');
    expect(page).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  });

  it('ma noi bo an khoi luoi nhu goc hidden:true', () => {
    for (const f of ['ismx', 'isty', 'parentId']) {
      expect(page).toContain(`name: '${f}'`);
    }
    expect(page).toContain("name: 'ismx', label: 'Mã chi tiết (ismx)', hideInForm: true, hideInTable: true");
    expect(page).toContain("name: 'isty', label: 'Trạng thái (isty)', hideInForm: true, hideInTable: true");
    expect(page).toContain("name: 'parentId', label: 'Mã cấp trên', hideInForm: true, hideInTable: true");
  });
});
