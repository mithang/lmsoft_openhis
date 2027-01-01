import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Unit dot-143 — parity MRQC: BFF patients (F-MRQC-1), don-xin + phe-duyet,
 * hang-muc, cham-diem, tin-nhan/gui, can-lam-sang, da-gui (mock lib).
 */
// Vòng 59 S1: route đi qua requireApiOperator nên mock session
// phải có withSessionRefresh passthrough — thiếu nó fixture đỏ
// sẵn trên nền (31 FAIL/6 file) thay vì kiểm nghiệp vụ. Giữ nguyên
// assertion cũ, khóa thêm số lần bọc gia hạn: 401 không bọc,
// mỗi response sau guard bọc đúng 1 lần.
vi.mock('@/lib/session', () => ({
  SESSION_COOKIE: 'ohis_next_session_mrqc',
  getSession: vi.fn(),
  withSessionRefresh: vi.fn((_req: unknown, res: unknown) => res),
}));
vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  getCenterPatients: vi.fn(),
  getInspectionExamination: vi.fn(),
  getSentNotices: vi.fn(),
  modifyApplyApprove: vi.fn(),
  sendQcNotice: vi.fn(),
}));
vi.mock('@/lib/mrqc-api', () => ({
  getBlApplyList: vi.fn(),
  updateApplyStatus: vi.fn(),
  getZkxmList: vi.fn(),
  getItemMxData: vi.fn(),
  submitQcItem: vi.fn(),
  deleteQcItem: vi.fn(),
  getScoreData: vi.fn(),
  getTyzkxm: vi.fn(),
  saveScoreDate: vi.fn(),
}));

// Vòng 59 S1 (tiếp): route phê duyệt gọi resolveOperatorDepartmentCode
// (dot-1402) — fixture cũ không mock baseapi nên lib thật kéo
// isBlankIdentityText từ session mock thiếu export, ném lỗi và route
// trả 502 thay vì kiểm nghiệp vụ. Mock như dot1402 vòng 58, trả khoa
// K01 của phiên OPERATOR để giữ nguyên assertion cũ.
vi.mock('@/lib/baseapi', () => ({
  resolveOperatorDepartmentCode: vi.fn(),
}));

import { getSession, withSessionRefresh } from '@/lib/session';
import { resolveOperatorDepartmentCode } from '@/lib/baseapi';
import {
  getCenterPatients,
  getInspectionExamination,
  getSentNotices,
  modifyApplyApprove,
  sendQcNotice,
} from '@/lib/manage-api';
import {
  deleteQcItem,
  getBlApplyList,
  getScoreData,
  saveScoreDate,
  submitQcItem,
  updateApplyStatus,
} from '@/lib/mrqc-api';
import { GET as patientsGET } from '@/app/api/qc/patients/route';
import { GET as canLamSangGET } from '@/app/api/qc/can-lam-sang/route';
import { GET as daGuiGET } from '@/app/api/qc/thong-bao/da-gui/route';
import { GET as donXinGET } from '@/app/api/qc/don-xin/route';
import { POST as pheDuyetPOST } from '@/app/api/qc/don-xin/phe-duyet/route';
import { GET as hangMucGET, POST as hangMucPOST, DELETE as hangMucDELETE } from '@/app/api/qc/hang-muc/route';
import { GET as chamDiemGET, POST as chamDiemPOST } from '@/app/api/qc/cham-diem/route';
import { POST as guiTinPOST } from '@/app/api/qc/tin-nhan/gui/route';

const mockedSession = vi.mocked(getSession);
const OPERATOR = {
  userId: 'x',
  userCode: '000000',
  userName: 'Quan tri vien',
  departmentCode: 'K01',
  topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
} as never;

function req(url: string, init?: ConstructorParameters<typeof NextRequest>[1]) {
  return new NextRequest(`http://127.0.0.1:3020${url}`, init);
}
function postReq(url: string, body: unknown) {
  return req(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedSession.mockReturnValue(OPERATOR);
  vi.mocked(resolveOperatorDepartmentCode).mockResolvedValue('K01');
});

describe('dot-143 F-MRQC-1 patients thật', () => {
  it('401 khi chưa login', async () => {
    mockedSession.mockReturnValue(null);
    const res = await patientsGET(req('/api/qc/patients'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(0);
    expect(res.status).toBe(401);
  });

  it('200 gọi getCenterPatients mặc định probe, không còn 503', async () => {
    vi.mocked(getCenterPatients).mockResolvedValue([{ Zyh: '01000', Xm: 'A Binh' }] as never);
    const res = await patientsGET(req('/api/qc/patients'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.count).toBe(1);
    expect(getCenterPatients).toHaveBeenCalledWith(
      { brbz: '1', ksrq: '2024-10-01 00:00:00', jsrq: '2024-12-31 23:59:59', srz: '' },
      '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    );
  });
});

describe('dot-143 can-lam-sang + da-gui', () => {
  it('can-lam-sang mặc định jy/zy zyh 01000', async () => {
    vi.mocked(getInspectionExamination).mockResolvedValue([] as never);
    const res = await canLamSangGET(req('/api/qc/can-lam-sang'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    expect(getInspectionExamination).toHaveBeenCalledWith(
      expect.objectContaining({ jzh: '01000', reportType: 'jy', mzzybz: 'zy' }),
      expect.any(String),
    );
  });

  it('da-gui dcl=1 lọc ZKNoticeBl + parse ContentData', async () => {
    vi.mocked(getSentNotices).mockResolvedValue([
      { GroupTag: 'ZKNoticeBl000000', ContentData: '{"xm":"A Binh","jzh":"01000","fknr":"Thieu"}', Title: 'QC' },
      { GroupTag: 'ZKNotice01', ContentData: '{}', Title: 'Khac' },
    ] as never);
    const res = await daGuiGET(req('/api/qc/thong-bao/da-gui?status=9&dcl=1'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    const json = await res.json();
    expect(json.count).toBe(1);
    expect(json.data[0].parsed.xm).toBe('A Binh');
  });
});

describe('dot-143 don-xin + phe-duyet', () => {
  it('danh sách trả rows + records', async () => {
    vi.mocked(getBlApplyList).mockResolvedValue({
      rows: [{ Id: 'PILOT-DEMO-001', ApplyStatus: 0 }],
      total: 1,
      page: 1,
      records: 3,
    } as never);
    const res = await donXinGET(req('/api/qc/don-xin?applyStutas=0'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    const json = await res.json();
    expect(json.count).toBe(1);
    expect(json.records).toBe(3);
  });

  it('phê duyệt: central trước, cục bộ sau, đúng user/dept phiên', async () => {
    vi.mocked(modifyApplyApprove).mockResolvedValue(true);
    vi.mocked(updateApplyStatus).mockResolvedValue(true);
    const res = await pheDuyetPOST(postReq('/api/qc/don-xin/phe-duyet', { shbhlist: 'PILOT-DEMO-001' }));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(resolveOperatorDepartmentCode).toHaveBeenCalledWith(OPERATOR);
    expect(res.status).toBe(200);
    expect(modifyApplyApprove).toHaveBeenCalledWith('PILOT-DEMO-001', '000000', 'K01', expect.any(String));
    expect(updateApplyStatus).toHaveBeenCalledWith('PILOT-DEMO-001', 'K01', '000000', expect.any(String));
  });

  it('phê duyệt central false → 409, không ghi cục bộ', async () => {
    vi.mocked(modifyApplyApprove).mockResolvedValue(false);
    const res = await pheDuyetPOST(postReq('/api/qc/don-xin/phe-duyet', { shbhlist: 'X' }));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(resolveOperatorDepartmentCode).toHaveBeenCalledWith(OPERATOR);
    expect(res.status).toBe(409);
    expect(updateApplyStatus).not.toHaveBeenCalled();
  });
});

describe('dot-143 hang-muc + cham-diem', () => {
  it('hang-muc GET/POST/DELETE gọi đúng lib', async () => {
    const { getZkxmList } = await import('@/lib/mrqc-api');
    vi.mocked(getZkxmList).mockResolvedValue([{ Id: 9, Name: 'Hang muc A' }] as never);
    const res = await hangMucGET(req('/api/qc/hang-muc?blmbId=MB1'));
    expect((await res.json()).count).toBe(1);

    vi.mocked(submitQcItem).mockResolvedValue(true);
    const post = await hangMucPOST(
      // dot-1659: payload insert đủ trường bắt buộc gốc (Bllmbmc/zklx/Remark).
      postReq('/api/qc/hang-muc', { item: { BlmbId: 'MB1', Bllmbmc: 'Mau A', zklx: '1', Name: 'A', Remark: 'Ghi chu', Score: 2, czlx: 'insert' } }),
    );
    expect(post.status).toBe(200);
    expect(submitQcItem).toHaveBeenCalledWith(expect.objectContaining({ czlx: 'insert' }), '000000', expect.any(String));

    vi.mocked(deleteQcItem).mockResolvedValue(true);
    const del = await hangMucDELETE(req('/api/qc/hang-muc?id=9', { method: 'DELETE' }));
        expect(withSessionRefresh).toHaveBeenCalledTimes(3);
    expect(del.status).toBe(200);
    expect(deleteQcItem).toHaveBeenCalledWith(9, expect.any(String));
  });

  it('cham-diem GET + POST lưu điểm', async () => {
    vi.mocked(getScoreData).mockResolvedValue([{ Code: '1', Name: 'A', Score: 2, qxs: 1 }] as never);
    const res = await chamDiemGET(req('/api/qc/cham-diem?bllx=MB1&zyh=01000'));
    expect((await res.json()).count).toBe(1);

    vi.mocked(saveScoreDate).mockResolvedValue(true);
    const post = await chamDiemPOST(
      postReq('/api/qc/cham-diem', { entity: [{ Code: '1', qxs: 2 }], bllx: 'MB1', blmc: 'Ho so', zyh: '01000' }),
    );
        expect(withSessionRefresh).toHaveBeenCalledTimes(2);
    expect(post.status).toBe(200);
    expect(saveScoreDate).toHaveBeenCalledWith(expect.any(Array), 'MB1', 'Ho so', '01000', '000000', expect.any(String));
  });
});

describe('dot-143 gui tin QC', () => {
  it('gửi đúng sendvo + zyysgh + userCode phiên', async () => {
    vi.mocked(sendQcNotice).mockResolvedValue(['notice-id-1']);
    const sendvo = { xm: 'A Binh', jzh: '01000', ks: 'Noi', ch: '1', zyys: 'BS', zklx: 'Dinh ky', hzwd: 'Benh an', fknr: 'Thieu chu ky', wtdj: '1', qxclsj: '2026-12-20', zkrq: '2026-12-15' };
    const res = await guiTinPOST(postReq('/api/qc/tin-nhan/gui', { sendvo, zyysgh: '000000' }));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    expect(sendQcNotice).toHaveBeenCalledWith(sendvo, '000000', '000000', expect.any(String));
  });

  it('thiếu zyysgh → 400', async () => {
    const res = await guiTinPOST(postReq('/api/qc/tin-nhan/gui', { sendvo: {}, zyysgh: '' }));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(400);
  });
});
