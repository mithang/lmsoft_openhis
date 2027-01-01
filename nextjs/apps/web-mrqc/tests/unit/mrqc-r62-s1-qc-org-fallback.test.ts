import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * Vòng 62 S1 (residual vòng 61): menu route đã chuẩn hóa tổ chức
 * phiên bằng normalizedUserOrganizeId (topOrganizeId thật ->
 * organizeId thật, cả hai thiếu -> 401 fail-closed không gia hạn
 * cookie), nhưng 23 route api/qc/* (27 handler) vẫn lấy thẳng
 * `operator.topOrganizeId ?? DEMO_ORGANIZE_ID`: phiên thiếu mã cấp
 * trên bị đọc/ghi dữ liệu dưới tổ chức demo, mã cấp trên
 * trắng/vô hình/bẩn giữa chuỗi chặn mất organizeId sạch (hoặc đi
 * thẳng lên upstream), mã kẹp khoảng trắng gửi nguyên văn. Trang
 * chon-co-so cũng lấy `(topOrganizeId ?? organizeId ?? '').trim()`
 * nên top trắng chặn organizeId thật, cơ sở hiện tại không khớp.
 * Nay mọi handler qc + chon-co-so dùng chung chuẩn vòng 61:
 * top thật thắng, trắng/vô hình/bẩn lùi organizeId sạch, cả hai
 * thiếu/trắng -> 401 trước 400/upstream, không gia hạn cookie;
 * hành vi lành tính (phiên có tổ chức thật) giữ nguyên.
 * Workflow: Planning (rà 23 file qc + chon-co-so + mẫu menu vòng
 * 61) -> Review (401 trước 400/upstream, không nới guard) ->
 * Development (chỉ qc routes + chon-co-so) -> Testing (file này
 * đỏ trước/xanh sau + regression họ session/menu/qc) -> Review ->
 * Publishing (parent).
 */
const hoisted = vi.hoisted(() => ({
  operator: {} as Record<string, unknown>,
  switchable: null as Array<{ organizeId: string; isCurrent: boolean }> | null,
}));

vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: 'org-demo-r62',
  getHisDoctors: vi.fn(),
  getCenterPatients: vi.fn(),
  getInspectionExamination: vi.fn(),
  getCenterBlwsTree: vi.fn(),
  getBllxTreeRecord: vi.fn(),
  getBllxRecord: vi.fn(),
  getBlmbRecord: vi.fn(),
  getCenterDiaglist: vi.fn(),
  modifyApplyApprove: vi.fn(),
  groupByMedRecord: vi.fn(),
  groupByMedRecordList: vi.fn(),
  getNoticeWaitProc: vi.fn(),
  getNoticeUnReadProc: vi.fn(),
  getSentNotices: vi.fn(),
  getNoticeGroups: vi.fn(),
  sendQcNotice: vi.fn(),
  getDoctorAdviceRecord: vi.fn(),
}));

vi.mock('@/lib/mrqc-api', () => ({
  getSysConfigList: vi.fn(),
  submitSysConfig: vi.fn(),
  getScoreData: vi.fn(),
  getTyzkxm: vi.fn(),
  saveScoreDate: vi.fn(),
  getBlApplyList: vi.fn(),
  updateApplyStatus: vi.fn(),
  deleteQcItem: vi.fn(),
  getItemMxData: vi.fn(),
  getZkxmList: vi.fn(),
  submitQcItem: vi.fn(),
  getStaffByDutyCode: vi.fn(),
}));

vi.mock('@/lib/baseapi', () => ({
  resolveOperatorDepartmentCode: vi.fn(),
  getOrgList: vi.fn(),
  getUserOrgList: vi.fn(),
}));

vi.mock('@/lib/drg-group', () => ({
  buildDrgRecord: vi.fn(),
  DrgRecordNotFoundError: class DrgRecordNotFoundError extends Error {},
  VENDOR_EXAMPLE_RECORD: { Index: 'vendor-r62' },
}));

vi.mock('@/lib/require-operator', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/require-operator')>();
  return { ...actual, requireOperator: vi.fn(async () => hoisted.operator) };
});

vi.mock('@/components/Shell', () => ({
  Shell: ({ children }: { children?: unknown }) => children ?? null,
}));

vi.mock('@/components/OrgSwitchList', () => ({
  OrgSwitchList: ({ orgs }: { orgs: Array<{ organizeId: string; isCurrent: boolean }> }) => {
    hoisted.switchable = orgs;
    return null;
  },
}));

import { GET as bacSi } from '@/app/api/qc/bac-si/route';
import { GET as benhNhanTrungTam } from '@/app/api/qc/benh-nhan-trung-tam/route';
import { GET as caiDatGet, POST as caiDatPost } from '@/app/api/qc/cai-dat/route';
import { GET as canLamSang } from '@/app/api/qc/can-lam-sang/route';
import { GET as cayBenhAn } from '@/app/api/qc/cay-benh-an/route';
import { GET as cayLoaiMauBenhAn } from '@/app/api/qc/cay-loai-mau-benh-an/route';
import { GET as cayLoaiMau } from '@/app/api/qc/cay-loai-mau/route';
import { GET as chamDiemGet, POST as chamDiemPost } from '@/app/api/qc/cham-diem/route';
import { GET as chanDoan } from '@/app/api/qc/chan-doan/route';
import { GET as donXin } from '@/app/api/qc/don-xin/route';
import { POST as donXinPheDuyet } from '@/app/api/qc/don-xin/phe-duyet/route';
import {
  DELETE as hangMucDelete,
  GET as hangMucGet,
  POST as hangMucPost,
} from '@/app/api/qc/hang-muc/route';
import { GET as loaiBenhAn } from '@/app/api/qc/loai-benh-an/route';
import { GET as mauBenhAn } from '@/app/api/qc/mau-benh-an/route';
import { GET as nhanVien } from '@/app/api/qc/nhan-vien/route';
import { GET as nhomDrg } from '@/app/api/qc/nhom-drg/route';
import { GET as patients } from '@/app/api/qc/patients/route';
import { GET as thongBaoChoXuLy } from '@/app/api/qc/thong-bao/cho-xu-ly/route';
import { GET as thongBaoChuaDoc } from '@/app/api/qc/thong-bao/chua-doc/route';
import { GET as thongBaoDaGui } from '@/app/api/qc/thong-bao/da-gui/route';
import { GET as thongBaoNhom } from '@/app/api/qc/thong-bao/nhom/route';
import { POST as tinNhanGui } from '@/app/api/qc/tin-nhan/gui/route';
import { GET as yLenh } from '@/app/api/qc/y-lenh/route';
import OrgChoosePage from '@/app/chon-co-so/page';
import * as manageApi from '@/lib/manage-api';
import * as mrqcApi from '@/lib/mrqc-api';
import * as baseApi from '@/lib/baseapi';
import * as drgGroup from '@/lib/drg-group';

type Handler = (req: NextRequest) => Promise<Response>;
type MockFn = ReturnType<typeof vi.fn>;

const BASE_OPERATOR = {
  userId: 'u-r62s1',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-top-r62',
  organizeId: 'org-r62',
};
const MINUTE = 60_000;

function getReq(cookie: string, path: string): NextRequest {
  return new NextRequest(`http://127.0.0.1:3020${path}`, {
    headers: { cookie: `${SESSION_COOKIE}=${cookie}` },
  });
}

function jsonReq(cookie: string, path: string, body: unknown): NextRequest {
  return new NextRequest(`http://127.0.0.1:3020${path}`, {
    method: 'POST',
    headers: {
      cookie: `${SESSION_COOKIE}=${cookie}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

/** 27 handler qc từng fallback DEMO + request hợp lệ + vị trí arg tổ chức upstream. */
const CASES: Array<{
  name: string;
  handler: Handler;
  makeReq: (cookie: string) => NextRequest;
  orgArgs: Array<[MockFn, number]>;
}> = [
  { name: 'bac-si GET', handler: bacSi, makeReq: (c) => getReq(c, '/api/qc/bac-si'), orgArgs: [[manageApi.getHisDoctors as MockFn, 0]] },
  { name: 'benh-nhan-trung-tam GET', handler: benhNhanTrungTam, makeReq: (c) => getReq(c, '/api/qc/benh-nhan-trung-tam'), orgArgs: [[manageApi.getCenterPatients as MockFn, 1]] },
  { name: 'cai-dat GET', handler: caiDatGet, makeReq: (c) => getReq(c, '/api/qc/cai-dat'), orgArgs: [[mrqcApi.getSysConfigList as MockFn, 1]] },
  { name: 'cai-dat POST', handler: caiDatPost, makeReq: (c) => jsonReq(c, '/api/qc/cai-dat', { code: 'X', value: '1' }), orgArgs: [[mrqcApi.submitSysConfig as MockFn, 3]] },
  { name: 'can-lam-sang GET', handler: canLamSang, makeReq: (c) => getReq(c, '/api/qc/can-lam-sang'), orgArgs: [[manageApi.getInspectionExamination as MockFn, 1]] },
  { name: 'cay-benh-an GET', handler: cayBenhAn, makeReq: (c) => getReq(c, '/api/qc/cay-benh-an'), orgArgs: [[manageApi.getCenterBlwsTree as MockFn, 1]] },
  { name: 'cay-loai-mau-benh-an GET', handler: cayLoaiMauBenhAn, makeReq: (c) => getReq(c, '/api/qc/cay-loai-mau-benh-an'), orgArgs: [[manageApi.getBllxTreeRecord as MockFn, 0]] },
  { name: 'cay-loai-mau GET', handler: cayLoaiMau, makeReq: (c) => getReq(c, '/api/qc/cay-loai-mau'), orgArgs: [[manageApi.getBllxRecord as MockFn, 0], [manageApi.getBlmbRecord as MockFn, 0]] },
  { name: 'cham-diem GET', handler: chamDiemGet, makeReq: (c) => getReq(c, '/api/qc/cham-diem?bllx=MB1&zyh=01000'), orgArgs: [[mrqcApi.getScoreData as MockFn, 2]] },
  { name: 'cham-diem POST', handler: chamDiemPost, makeReq: (c) => jsonReq(c, '/api/qc/cham-diem', { entity: [{ Code: '1', qxs: 0 }], bllx: 'MB1', zyh: '01000' }), orgArgs: [[mrqcApi.saveScoreDate as MockFn, 5]] },
  { name: 'chan-doan GET', handler: chanDoan, makeReq: (c) => getReq(c, '/api/qc/chan-doan'), orgArgs: [[manageApi.getCenterDiaglist as MockFn, 1]] },
  { name: 'don-xin GET', handler: donXin, makeReq: (c) => getReq(c, '/api/qc/don-xin'), orgArgs: [[mrqcApi.getBlApplyList as MockFn, 1]] },
  { name: 'don-xin/phe-duyet POST', handler: donXinPheDuyet, makeReq: (c) => jsonReq(c, '/api/qc/don-xin/phe-duyet', { shbhlist: 'A1' }), orgArgs: [[manageApi.modifyApplyApprove as MockFn, 3], [mrqcApi.updateApplyStatus as MockFn, 3]] },
  { name: 'hang-muc GET', handler: hangMucGet, makeReq: (c) => getReq(c, '/api/qc/hang-muc'), orgArgs: [[mrqcApi.getZkxmList as MockFn, 1]] },
  { name: 'hang-muc POST', handler: hangMucPost, makeReq: (c) => jsonReq(c, '/api/qc/hang-muc', { item: { BlmbId: 'MB1', Bllmbmc: 'Mẫu bệnh án', zklx: '2', Name: 'Hạng mục', Remark: 'Ghi chú', Score: 1, czlx: 'insert' } }), orgArgs: [[mrqcApi.submitQcItem as MockFn, 2]] },
  { name: 'hang-muc DELETE', handler: hangMucDelete, makeReq: (c) => new NextRequest('http://127.0.0.1:3020/api/qc/hang-muc?id=9', { method: 'DELETE', headers: { cookie: `${SESSION_COOKIE}=${c}` } }), orgArgs: [[mrqcApi.deleteQcItem as MockFn, 1]] },
  { name: 'loai-benh-an GET', handler: loaiBenhAn, makeReq: (c) => getReq(c, '/api/qc/loai-benh-an'), orgArgs: [[manageApi.getBllxRecord as MockFn, 0]] },
  { name: 'mau-benh-an GET', handler: mauBenhAn, makeReq: (c) => getReq(c, '/api/qc/mau-benh-an'), orgArgs: [[manageApi.getBlmbRecord as MockFn, 0]] },
  { name: 'nhan-vien GET', handler: nhanVien, makeReq: (c) => getReq(c, '/api/qc/nhan-vien'), orgArgs: [[mrqcApi.getStaffByDutyCode as MockFn, 2]] },
  { name: 'nhom-drg GET', handler: nhomDrg, makeReq: (c) => getReq(c, '/api/qc/nhom-drg?zyh=01000'), orgArgs: [[drgGroup.buildDrgRecord as MockFn, 1], [manageApi.groupByMedRecord as MockFn, 1]] },
  { name: 'patients GET', handler: patients, makeReq: (c) => getReq(c, '/api/qc/patients'), orgArgs: [[manageApi.getCenterPatients as MockFn, 1]] },
  { name: 'thong-bao/cho-xu-ly GET', handler: thongBaoChoXuLy, makeReq: (c) => getReq(c, '/api/qc/thong-bao/cho-xu-ly'), orgArgs: [[manageApi.getNoticeWaitProc as MockFn, 0]] },
  { name: 'thong-bao/chua-doc GET', handler: thongBaoChuaDoc, makeReq: (c) => getReq(c, '/api/qc/thong-bao/chua-doc'), orgArgs: [[manageApi.getNoticeUnReadProc as MockFn, 0]] },
  { name: 'thong-bao/da-gui GET', handler: thongBaoDaGui, makeReq: (c) => getReq(c, '/api/qc/thong-bao/da-gui'), orgArgs: [[manageApi.getSentNotices as MockFn, 3]] },
  { name: 'thong-bao/nhom GET', handler: thongBaoNhom, makeReq: (c) => getReq(c, '/api/qc/thong-bao/nhom'), orgArgs: [[manageApi.getNoticeGroups as MockFn, 0]] },
  { name: 'tin-nhan/gui POST', handler: tinNhanGui, makeReq: (c) => jsonReq(c, '/api/qc/tin-nhan/gui', { sendvo: { zyys: 'BS', fknr: 'Nội dung', qxclsj: '2027-01-02', zkrq: '2027-01-02' }, zyysgh: 'BS1' }), orgArgs: [[manageApi.sendQcNotice as MockFn, 3]] },
  { name: 'y-lenh GET', handler: yLenh, makeReq: (c) => getReq(c, '/api/qc/y-lenh'), orgArgs: [[manageApi.getDoctorAdviceRecord as MockFn, 2]] },
];

const ALL_UPSTREAM: MockFn[] = [
  ...Object.values(manageApi),
  ...Object.values(mrqcApi),
  ...Object.values(baseApi),
  drgGroup.buildDrgRecord,
].filter((v): v is MockFn => typeof v === 'function');

describe('mrqc-r62-s1 qc routes: tổ chức phiên chuẩn hóa như menu vòng 61, không fallback demo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.setSystemTime(Date.UTC(2027, 3, 11, 0, 0, 0));
    for (const fn of ALL_UPSTREAM) fn.mockResolvedValue([] as never);
    (mrqcApi.getBlApplyList as MockFn).mockResolvedValue({ rows: [], records: 0, total: 0 } as never);
    (manageApi.modifyApplyApprove as MockFn).mockResolvedValue(true as never);
    (mrqcApi.updateApplyStatus as MockFn).mockResolvedValue(true as never);
    (manageApi.sendQcNotice as MockFn).mockResolvedValue(['id1'] as never);
    (baseApi.resolveOperatorDepartmentCode as MockFn).mockResolvedValue('KHOA1' as never);
    (drgGroup.buildDrgRecord as MockFn).mockResolvedValue({
      gender: '1', age: 30, dept: 'Khoa', inHospitalTime: '2027-01-01', zdList: [],
    } as never);
    (manageApi.groupByMedRecord as MockFn).mockResolvedValue({
      Index: '01000', status: 'ok', mdc: null, adrg: null, drg: null, messages: [],
    } as never);
    hoisted.switchable = null;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  /** Mint phiên rồi nhảy tới phút 29 (qua throttle gia hạn). */
  function agedSessionId(operator: Record<string, unknown>): string {
    const s = createSession(operator as never);
    vi.setSystemTime(Date.now() + 29 * MINUTE);
    return s.id;
  }

  it('top trắng không chặn organizeId sạch (kẹp khoảng trắng): cả 27 handler gửi mã cấp dưới đã chuẩn hóa, vẫn gia hạn cookie', async () => {
    expect(CASES).toHaveLength(27);
    for (const c of CASES) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: '   ', organizeId: '  org-r62  ' });
      const res = await c.handler(c.makeReq(id));
      expect(res.status, c.name).toBe(200);
      expect(res.headers.get('Set-Cookie') ?? '', c.name).toContain('Max-Age=1800');
      for (const [fn, argIdx] of c.orgArgs) {
        expect(fn, c.name).toHaveBeenCalled();
        expect(fn.mock.calls[0][argIdx], c.name).toBe('org-r62');
      }
    }
  });

  it('top thiếu/vô hình/bẩn giữa chuỗi cũng lùi organizeId sạch (đọc + ghi đại diện), không tổ chức demo', async () => {
    const subset = CASES.filter((c) => ['bac-si GET', 'cham-diem POST', 'hang-muc DELETE'].includes(c.name));
    for (const topOrganizeId of [null, undefined, '', '\u200b', 'org\u200btop']) {
      for (const c of subset) {
        vi.clearAllMocks();
        const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId });
        const res = await c.handler(c.makeReq(id));
        expect(res.status, `${c.name} top=${String(topOrganizeId)}`).toBe(200);
        for (const [fn, argIdx] of c.orgArgs) {
          expect(fn.mock.calls[0][argIdx], c.name).toBe('org-r62');
        }
      }
    }
  });

  it('top thật thắng organizeId và được chuẩn hóa hai đầu ở cả 27 handler (hành vi lành tính giữ nguyên)', async () => {
    for (const c of CASES) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: '  org-top-r62  ' });
      const res = await c.handler(c.makeReq(id));
      expect(res.status, c.name).toBe(200);
      for (const [fn, argIdx] of c.orgArgs) {
        expect(fn.mock.calls[0][argIdx], c.name).toBe('org-top-r62');
      }
    }
  });

  it('cả hai thiếu: cả 27 handler 401 fail-closed, không gia hạn cookie, không gọi upstream', async () => {
    for (const c of CASES) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: null, organizeId: null });
      const res = await c.handler(c.makeReq(id));
      expect(res.status, c.name).toBe(401);
      expect(res.headers.get('Set-Cookie'), c.name).toBeNull();
      await expect(res.json(), c.name).resolves.toMatchObject({
        ok: false,
        error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại',
        kind: 'AUTH',
      });
      for (const fn of ALL_UPSTREAM) {
        expect(fn, c.name).not.toHaveBeenCalled();
      }
    }
  });

  it('cả hai trắng/vô hình/bẩn: 401 như thiếu hẳn; 401 đứng trước 400 tham số lạ', async () => {
    for (const operator of [
      { ...BASE_OPERATOR, topOrganizeId: '', organizeId: '   ' },
      { ...BASE_OPERATOR, topOrganizeId: '\u200b', organizeId: undefined },
      { ...BASE_OPERATOR, topOrganizeId: 'org\u200btop', organizeId: 'org\u200bcon' },
    ]) {
      vi.clearAllMocks();
      const id = agedSessionId(operator);
      const res = await bacSi(getReq(id, '/api/qc/bac-si'));
      expect(res.status).toBe(401);
      expect(res.headers.get('Set-Cookie')).toBeNull();
      expect(manageApi.getHisDoctors).not.toHaveBeenCalled();
    }

    vi.clearAllMocks();
    const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: null, organizeId: '' });
    const badQuery = await bacSi(getReq(id, '/api/qc/bac-si?la=1'));
    expect(badQuery.status).toBe(401);
    expect(badQuery.headers.get('Set-Cookie')).toBeNull();
    const badDelete = await hangMucDelete(
      new NextRequest('http://127.0.0.1:3020/api/qc/hang-muc?id=abc', {
        method: 'DELETE',
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(badDelete.status).toBe(401);
    expect(mrqcApi.deleteQcItem).not.toHaveBeenCalled();
  });

  it('chon-co-so: top trắng/bẩn không chặn organizeId thật, top thật thắng, cả hai trắng không bịa cơ sở hiện tại', async () => {
    // JSX trang biên dịch classic runtime trong vitest cần React toàn cục.
    (globalThis as { React?: typeof React }).React = React;
    const orgs = [
      { organizeId: 'org-r62', topOrganizeId: 'org-top-r62', name: 'Bệnh viện mẫu', code: 'BV' },
      { organizeId: 'org-top-r62', topOrganizeId: 'org-top-r62', name: 'Cơ sở cấp trên', code: 'CT' },
    ];
    (baseApi.getUserOrgList as MockFn).mockResolvedValue(orgs as never);
    (baseApi.getOrgList as MockFn).mockResolvedValue(orgs as never);

    for (const topOrganizeId of ['   ', '\u200b', 'org\u200btop', null]) {
      hoisted.operator = { ...BASE_OPERATOR, topOrganizeId };
      const html = renderToStaticMarkup(await OrgChoosePage());
      expect(html, `top=${String(topOrganizeId)}`).toContain('Bệnh viện mẫu');
      expect(hoisted.switchable?.find((o) => o.organizeId === 'org-r62')?.isCurrent).toBe(true);
      expect(hoisted.switchable?.find((o) => o.organizeId === 'org-top-r62')?.isCurrent).toBe(false);
    }

    hoisted.operator = { ...BASE_OPERATOR, topOrganizeId: '  org-top-r62  ' };
    const htmlTop = renderToStaticMarkup(await OrgChoosePage());
    expect(htmlTop).toContain('Cơ sở cấp trên');
    expect(hoisted.switchable?.find((o) => o.organizeId === 'org-top-r62')?.isCurrent).toBe(true);

    hoisted.operator = { ...BASE_OPERATOR, topOrganizeId: ' ', organizeId: '' };
    const htmlNone = renderToStaticMarkup(await OrgChoosePage());
    expect(htmlNone).toContain('chưa xác định được từ dữ liệu trả về');
    expect(hoisted.switchable?.every((o) => !o.isCurrent)).toBe(true);
  });

  it('nguồn: không route api/qc nào còn fallback DEMO_ORGANIZE_ID, chon-co-so dùng normalizedUserOrganizeId', () => {
    const qcDir = join(process.cwd(), 'src/app/api/qc');
    const routeFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, entry.name);
        if (entry.isDirectory()) walk(p);
        else if (entry.name === 'route.ts') routeFiles.push(p);
      }
    };
    walk(qcDir);
    expect(routeFiles.length).toBeGreaterThanOrEqual(25);
    for (const file of routeFiles) {
      expect(readFileSync(file, 'utf8'), file).not.toContain('DEMO_ORGANIZE_ID');
    }
    const page = readFileSync(join(process.cwd(), 'src/app/chon-co-so/page.tsx'), 'utf8');
    expect(page).toContain('normalizedUserOrganizeId(operator)');
  });
});
