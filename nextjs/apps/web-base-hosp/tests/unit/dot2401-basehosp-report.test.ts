import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  ackMessageFromData,
  buildDetailPayload,
  buildMainPayload,
  classifyRow,
  deleteDetail,
  deleteMain,
  detailInfoFromRow,
  fetchDetailInfo,
  fetchHospitalOptions,
  fetchParentInfo,
  fetchTree,
  hospitalOptionsFromRows,
  parentInfoFromRow,
  setDetailStatus,
  submitDetail,
  submitMain,
  treeFromRows,
  type ReportFetch,
} from '@/app/he-thong/bao-cao/report';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2401 (review vòng 8B, A189/A193/A196 + A187/A188/A190/A191/
 * A192/A194/A195): quản lý báo cáo ReportManagement. Gốc Web MVC
 * ReportManagementController + Views/ReportManagement/{Index,Form,
 * MianForm}.cshtml + SysReportDmnService:
 * - Index: cây GetReportTree {keyword, ReportType mặc định "1"}; nút
 *   gốc parentId=null chỉ "thêm báo cáo chính" (ReportMainAdd Id);
 *   dòng chính ismx="0" thêm chi tiết (ReportAdd Id) + xóa chính
 *   ReportDelMain {ReportId:Id}; dòng chi tiết ismx!="0" Bật/Vô hiệu
 *   ReportStopOrON {ReportId:ismx, ReportStatus:"1"/"0"} theo isty,
 *   Sửa Form Type=update, Xóa ReportDel {ReportId:ismx}; [Dừng] khi
 *   isty="0". Chạy/thiết kế = iframe ReportUrl (BLOCKED, không nút giả).
 * - MianForm (thêm chính): GetReportMXTree {ReportId} nạp SystemName
 *   disabled + SystemCode ẩn; HospitalCode select
 *   Organize/GetChildTreeSelectJson bắt buộc, ReportType 1/2,
 *   ReportName, px -> SubmitFormMain entity{...,ReportID}.
 * - Form thêm chi tiết: GetReportMXTree {ReportId:Id chính} nạp
 *   ReportName cha/ReportCode disabled + SystemCode ẩn; HospitalCode
 *   select bắt buộc, Name* -> SubmitForm entity{ReportName:Name,...,
 *   ReportID} không Type. Form sửa: GetReportMXData {ReportId:ismx}
 *   nạp Name=ReportName, báo cáo cha=mc disabled, ReportCode disabled,
 *   HospitalCode, SystemCode -> SubmitForm Type=update.
 * Trang Next cũ BaseCrudClient generic trộn chính/chi tiết: preload
 * GetReportMXData cho mọi dòng, submit luôn SubmitFormMain, xóa luôn
 * ReportDelMain (xóa chi tiết gửi nhầm Id "mx.."), không caller
 * A189 GetReportMXTree/A193 ReportDel/A196 SubmitForm; allowlist
 * GetReportMXData khai 'rows' trong khi API trả VO đơn -> BFF fail
 * schema. Test mock fetch/fixture thuần — không login, không ghi DB.
 */

function mockFetch(body: unknown, ok = true, status = 200) {
  const fn = vi.fn(async () => ({
    ok,
    status,
    json: async () => body,
  }));
  return fn as unknown as ReportFetch & ReturnType<typeof vi.fn>;
}

const rootRow = {
  Id: '1', id: '1', parentId: null, ReportName: 'Hệ thống HIS',
  ismx: '0', isty: '1', ReportCode: '0', isLeaf: false,
  expanded: true, hasChildren: true,
};
const mainRow = {
  Id: '3', id: '3', parentId: '1', ReportName: 'Báo cáo khám bệnh',
  ismx: '0', isty: '1', ReportCode: '02', isLeaf: false,
  expanded: true, hasChildren: true,
};
const detailRow = {
  Id: 'mx6', id: 'mx6', parentId: '3', ReportName: 'Khám bệnh ngày',
  ismx: '6', isty: '0', ReportCode: '02', isLeaf: true,
  expanded: false, hasChildren: false,
};
const detailOnRow = { ...detailRow, Id: 'mx7', id: 'mx7', ismx: '7', isty: '1' };

describe('dot-2401 cây báo cáo GetReportTree', () => {
  it('phân loại gốc/chính/chi tiết + thứ tự DFS + độ sâu đúng gốc', () => {
    const rows = treeFromRows([detailRow, rootRow, detailOnRow, mainRow]);
    expect(rows.map((r) => [r.id, r.kind, r.depth])).toEqual([
      ['1', 'root', 0],
      ['3', 'main', 1],
      ['mx6', 'detail', 2],
      ['mx7', 'detail', 2],
    ]);
    expect(classifyRow(rows[2])).toBe('detail');
    expect(rows[2].stopped).toBe(true);
    expect(rows[3].stopped).toBe(false);
  });

  it('fail-closed: thiếu id/ismx, ismx không nguyên, id chi tiết lệch mx+ismx, trùng id, chu trình', () => {
    for (const bad of [
      null, 'x', [{ ...rootRow, id: '', Id: '' }],
      [{ ...mainRow, ismx: '' }], [{ ...mainRow, ismx: 'a' }],
      [{ ...detailRow, id: 'mx9', Id: 'mx9' }],
      [rootRow, rootRow],
      [{ ...mainRow, parentId: '3' }],
      [{ ...rootRow, ReportName: { x: 1 } }],
      [{ ...detailRow, isty: null }],
    ]) {
      expect(() => treeFromRows(bad)).toThrow();
    }
    expect(treeFromRows([])).toEqual([]);
  });

  it('dòng mồ côi do lọc keyword SQL vẫn hiện (không mất dòng thật)', () => {
    const rows = treeFromRows([detailRow]);
    expect(rows).toHaveLength(1);
    expect(rows[0].depth).toBe(0);
  });

  it('fetchTree gửi keyword + ReportType đúng gốc, loại lạ chặn trước khi gọi', async () => {
    const f = mockFetch({ ok: true, data: [rootRow] });
    await fetchTree(f, ' khám ', '2');
    expect(String(f.mock.calls[0][0])).toContain('action=ReportManagement_GetReportTree');
    expect(String(f.mock.calls[0][0])).toContain('keyword=kh%C3%A1m');
    expect(String(f.mock.calls[0][0])).toContain('ReportType=2');
    await expect(fetchTree(f, '', '3')).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('dot-2401 form chính/chi tiết preload', () => {
  it('parentInfoFromRow: GetReportMXTree VO đơn, null/hỏng -> lỗi tường minh', () => {
    expect(parentInfoFromRow({
      ReportCode: '02', ReportName: 'Báo cáo khám bệnh',
      SystemCode: 'HIS', SystemName: 'Hệ thống HIS', HospitalCode: '*',
    })).toEqual({
      reportCode: '02', reportName: 'Báo cáo khám bệnh',
      systemCode: 'HIS', systemName: 'Hệ thống HIS', hospitalCode: '*',
    });
    for (const bad of [null, [], 'x', { ReportCode: {} }]) {
      expect(() => parentInfoFromRow(bad)).toThrow();
    }
  });

  it('detailInfoFromRow: GetReportMXData Name=ReportName, cha=mc, ReportID khớp ismx', () => {
    const info = detailInfoFromRow({
      ly: '1', ReportID: 6, ReportCode: '02', SystemCode: 'HIS',
      HospitalCode: 'org1', ReportName: 'Khám bệnh ngày', mc: 'Báo cáo khám bệnh',
    }, '6');
    expect(info).toEqual({
      reportId: '6', name: 'Khám bệnh ngày', parentName: 'Báo cáo khám bệnh',
      reportCode: '02', systemCode: 'HIS', hospitalCode: 'org1',
    });
    expect(() => detailInfoFromRow({ ReportID: 9, ReportName: 'x' }, '6')).toThrow();
    expect(() => detailInfoFromRow(null, '6')).toThrow();
  });

  it('fetchParentInfo/fetchDetailInfo gọi đúng action + ReportId', async () => {
    const f1 = mockFetch({ ok: true, data: { ReportCode: '02', ReportName: 'A', SystemCode: 'HIS', SystemName: 'S', HospitalCode: null } });
    await fetchParentInfo(f1, '3');
    expect(String(f1.mock.calls[0][0])).toContain('action=ReportManagement_GetReportMXTree');
    expect(String(f1.mock.calls[0][0])).toContain('ReportId=3');
    const f2 = mockFetch({ ok: true, data: { ReportID: 6, ReportCode: '02', SystemCode: 'HIS', HospitalCode: 'org1', ReportName: 'N', mc: 'P' } });
    await fetchDetailInfo(f2, '6');
    expect(String(f2.mock.calls[0][0])).toContain('action=ReportManagement_GetReportMXData');
    expect(String(f2.mock.calls[0][0])).toContain('ReportId=6');
  });

  it('hospitalOptions: Node id/text Organize_GetChildTreeSelectJson, fail-closed thiếu/trùng gộp', async () => {
    expect(hospitalOptionsFromRows([
      { id: 'org1', text: 'Bệnh viện A' },
      { id: 'org1', text: 'Bệnh viện A' },
      { id: '*', text: 'Tất cả' },
    ])).toEqual([
      { value: 'org1', label: 'Bệnh viện A' },
      { value: '*', label: 'Tất cả' },
    ]);
    for (const bad of [null, [{ id: '', text: 'x' }], [{ id: 'a' }], [{ id: 'a', text: {} }]]) {
      expect(() => hospitalOptionsFromRows(bad)).toThrow();
    }
    const f = mockFetch({ ok: true, data: [{ id: 'org1', text: 'Bệnh viện A' }] });
    await fetchHospitalOptions(f);
    expect(String(f.mock.calls[0][0])).toContain('action=Organize_GetChildTreeSelectJson');
  });
});

describe('dot-2401 payload ghi đúng gốc', () => {
  const parent = {
    reportCode: '02', reportName: 'Báo cáo khám bệnh',
    systemCode: 'HIS', systemName: 'Hệ thống HIS', hospitalCode: '*',
  };

  it('buildMainPayload: entity SubmitFormMain, ReportID nút gốc, px nguyên >=0', () => {
    expect(buildMainPayload('1', parent, {
      hospitalCode: 'org1', reportType: '1', reportName: ' Báo cáo mới ', px: '5',
    })).toEqual({
      entity: {
        ReportID: 1, HospitalCode: 'org1', SystemName: 'Hệ thống HIS',
        SystemCode: 'HIS', ReportType: '1', ReportName: 'Báo cáo mới', px: '5',
      },
    });
    expect(() => buildMainPayload('1', parent, {
      hospitalCode: '', reportType: '1', reportName: 'x', px: '1',
    })).toThrow('Vui lòng chọn bệnh viện');
    expect(() => buildMainPayload('mx6', parent, {
      hospitalCode: 'org1', reportType: '1', reportName: 'x', px: '1',
    })).toThrow();
    expect(() => buildMainPayload('1', parent, {
      hospitalCode: 'org1', reportType: '3', reportName: 'x', px: '1',
    })).toThrow();
    expect(() => buildMainPayload('1', parent, {
      hospitalCode: 'org1', reportType: '1', reportName: 'x', px: '-1',
    })).toThrow();
    expect(() => buildMainPayload('1', parent, {
      hospitalCode: 'org1', reportType: '1', reportName: ' ', px: '1',
    })).toThrow();
  });

  it('buildDetailPayload thêm: không Type, ReportName=Name, ReportCode/SystemCode từ cha', () => {
    expect(buildDetailPayload({
      mode: 'add', reportId: '3', parent, hospitalCode: 'org1', name: ' Chi tiết mới ',
    })).toEqual({
      entity: {
        ReportID: 3, HospitalCode: 'org1', ReportName: 'Chi tiết mới',
        ReportCode: '02', SystemCode: 'HIS',
      },
    });
  });

  it('buildDetailPayload sửa: Type=update cấp cao nhất + ReportID=ismx', () => {
    const detail = {
      reportId: '6', name: 'Khám bệnh ngày', parentName: 'Báo cáo khám bệnh',
      reportCode: '02', systemCode: 'HIS', hospitalCode: 'org1',
    };
    expect(buildDetailPayload({
      mode: 'update', detail, hospitalCode: 'org2', name: 'Tên mới',
    })).toEqual({
      Type: 'update',
      entity: {
        ReportID: 6, HospitalCode: 'org2', ReportName: 'Tên mới',
        ReportCode: '02', SystemCode: 'HIS',
      },
    });
    expect(() => buildDetailPayload({
      mode: 'add', reportId: '3', parent, hospitalCode: '', name: 'x',
    })).toThrow('Vui lòng chọn bệnh viện');
    expect(() => buildDetailPayload({
      mode: 'add', reportId: '3', parent: { ...parent, reportCode: '' },
      hospitalCode: 'org1', name: 'x',
    })).toThrow();
  });

  it('submit/delete/status POST đúng action + payload, ack hỏng -> chưa xác nhận', async () => {
    const ack = { ok: true, data: { result: { message: '' } } };
    const f = mockFetch(ack);
    await submitMain(f, '1', parent, {
      hospitalCode: 'org1', reportType: '2', reportName: 'Mới', px: '0',
    });
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toMatchObject({
      action: 'ReportManagement_SubmitFormMain',
      entity: { ReportID: 1, ReportType: '2' },
    });
    await submitDetail(f, {
      mode: 'add', reportId: '3', parent, hospitalCode: 'org1', name: 'Chi tiết',
    });
    const detailBody = JSON.parse(String(f.mock.calls[1][1]?.body));
    expect(detailBody.action).toBe('ReportManagement_SubmitForm');
    expect(detailBody).not.toHaveProperty('Type');
    await deleteDetail(f, '6');
    expect(JSON.parse(String(f.mock.calls[2][1]?.body))).toEqual({
      action: 'ReportManagement_ReportDel', ReportId: '6',
    });
    await deleteMain(f, '3');
    expect(JSON.parse(String(f.mock.calls[3][1]?.body))).toEqual({
      action: 'ReportManagement_ReportDelMain', ReportId: '3',
    });
    await setDetailStatus(f, '6', '1');
    expect(JSON.parse(String(f.mock.calls[4][1]?.body))).toEqual({
      action: 'ReportManagement_ReportStopOrON', ReportId: '6', ReportStatus: '1',
    });
    await expect(setDetailStatus(f, '6', '2')).rejects.toThrow();
    await expect(deleteDetail(f, 'mx6')).rejects.toThrow();
    expect(ackMessageFromData({ result: { message: '' } })).toBe('Thao tác thành công.');
    expect(() => ackMessageFromData({ result: {} })).toThrow('Chưa xác nhận');
    expect(() => ackMessageFromData(null)).toThrow('Chưa xác nhận');
  });
});

describe('dot-2401 wiring trang + allowlist', () => {
  const appRoot = join(process.cwd());
  const page = readFileSync(join(appRoot, 'src/app/he-thong/bao-cao/page.tsx'), 'utf8');
  const client = readFileSync(join(appRoot, 'src/app/he-thong/bao-cao/ReportClient.tsx'), 'utf8');

  it('trang dùng ReportClient riêng, không BaseCrudClient generic trộn chính/chi tiết', () => {
    expect(page).toContain('ReportClient');
    expect(page).not.toContain("from '@/components/BaseCrudClient'");
    expect(page).toContain('Chạy/thiết kế báo cáo chưa mở ở cổng mới');
    expect(page).toContain('cấu hình ReportUrl');
    expect(client).not.toContain('kyedit');
    expect(client).not.toContain('postMessage');
  });

  it('client: thao tác theo loại dòng đúng Index gốc, xác nhận xóa, khóa khi chưa nạp form', () => {
    for (const label of [
      'Thêm báo cáo chính', 'Thêm chi tiết', 'Xóa báo cáo chính',
      'Bật', 'Vô hiệu', 'Sửa', 'Xóa chi tiết', '[Dừng]',
      'Tên báo cáo', 'Báo cáo chương trình', 'Báo cáo truy vấn',
    ]) {
      expect(client, label).toContain(label);
    }
    expect(client).toContain('Bạn có chắc muốn xóa báo cáo hiện tại?');
  });

  it('allowlist: GetReportMXData VO đơn khai any như GetReportMXTree, ghi đủ 5 action', () => {
    expect(BASE_READ_ACTIONS.ReportManagement_GetReportMXData).toBe('any');
    expect(BASE_READ_ACTIONS.ReportManagement_GetReportMXTree).toBe('any');
    expect(BASE_READ_ACTIONS.ReportManagement_GetReportTree).toBe('any');
    for (const a of [
      'ReportManagement_SubmitForm', 'ReportManagement_SubmitFormMain',
      'ReportManagement_ReportDel', 'ReportManagement_ReportDelMain',
      'ReportManagement_ReportStopOrON',
    ]) {
      expect(BASE_WRITE_ACTIONS[a], a).toBe('ack');
    }
  });
});
