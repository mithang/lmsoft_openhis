import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { resolveWriteActorCode } from '@/lib/user-token';

/**
 * Vòng 71 S1 (residual vòng 70): vòng 70 chuẩn hóa fail-closed
 * mã người thao tác trong lib (requireWriteActorCode), nhưng năm
 * route ghi QC vẫn chọn ứng viên bằng `userCode ?? rygh ?? ''`
 * nên userCode trắng/toàn vô hình (phiên vẫn hợp lệ khi userId
 * thật) chặn mất rygh thật rồi bị lib chặn, thay vì lùi rygh
 * sạch như trước. Nay route chọn ứng viên bằng
 * resolveWriteActorCode: userCode chuẩn hóa được thì thắng
 * (đệm hai đầu bị bỏ), userCode trắng/bẩn giữa chuỗi/sai kiểu
 * lùi rygh sạch (cũng chuẩn hóa), cả hai không dùng được thì
 * fail-closed ném lỗi phiên thiếu mã người thao tác TRƯỚC mọi
 * upstream (phe-duyet giữ 409 rõ, bốn route còn lại 502 như
 * vòng 70); requireWriteActorCode trong lib giữ nguyên làm
 * chốt thứ hai. Mock toàn bộ lib ghi, không ghi thật.
 */
vi.mock('@/lib/manage-api', () => ({
  modifyApplyApprove: vi.fn(),
  sendQcNotice: vi.fn(),
}));

vi.mock('@/lib/mrqc-api', () => ({
  getSysConfigList: vi.fn(),
  submitSysConfig: vi.fn(),
  getScoreData: vi.fn(),
  getTyzkxm: vi.fn(),
  saveScoreDate: vi.fn(),
  updateApplyStatus: vi.fn(),
  deleteQcItem: vi.fn(),
  getItemMxData: vi.fn(),
  getZkxmList: vi.fn(),
  submitQcItem: vi.fn(),
}));

vi.mock('@/lib/baseapi', () => ({
  resolveOperatorDepartmentCode: vi.fn(),
}));

import { POST as caiDatPost } from '@/app/api/qc/cai-dat/route';
import { POST as chamDiemPost } from '@/app/api/qc/cham-diem/route';
import { POST as pheDuyetPost } from '@/app/api/qc/don-xin/phe-duyet/route';
import { POST as hangMucPost } from '@/app/api/qc/hang-muc/route';
import { POST as tinNhanGuiPost } from '@/app/api/qc/tin-nhan/gui/route';
import * as manageApi from '@/lib/manage-api';
import * as mrqcApi from '@/lib/mrqc-api';
import * as baseApi from '@/lib/baseapi';

type Handler = (req: NextRequest) => Promise<Response>;
type MockFn = ReturnType<typeof vi.fn>;

const BASE_OPERATOR = {
  userId: 'u-r71s1',
  userCode: '000000',
  userName: 'Quản trị',
  rygh: 'RY-R71',
  topOrganizeId: 'org-r71',
};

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

/** Năm route ghi QC + vị trí arg mã người thao tác ở lib phía sau. */
const CASES: Array<{
  name: string;
  handler: Handler;
  makeReq: (cookie: string) => NextRequest;
  actorArgs: Array<[MockFn, number]>;
  blockedStatus: number;
}> = [
  {
    name: 'cai-dat POST',
    handler: caiDatPost,
    makeReq: (c) => jsonReq(c, '/api/qc/cai-dat', { code: 'CFG-R71', value: '1' }),
    actorArgs: [[mrqcApi.submitSysConfig as MockFn, 2]],
    blockedStatus: 502,
  },
  {
    name: 'cham-diem POST',
    handler: chamDiemPost,
    makeReq: (c) =>
      jsonReq(c, '/api/qc/cham-diem', { entity: [{ Code: '1', qxs: 0 }], bllx: 'MB1', zyh: '01000' }),
    actorArgs: [[mrqcApi.saveScoreDate as MockFn, 4]],
    blockedStatus: 502,
  },
  {
    name: 'don-xin/phe-duyet POST',
    handler: pheDuyetPost,
    makeReq: (c) => jsonReq(c, '/api/qc/don-xin/phe-duyet', { shbhlist: 'A1' }),
    actorArgs: [
      [manageApi.modifyApplyApprove as MockFn, 1],
      [mrqcApi.updateApplyStatus as MockFn, 2],
    ],
    blockedStatus: 409,
  },
  {
    name: 'hang-muc POST',
    handler: hangMucPost,
    makeReq: (c) =>
      jsonReq(c, '/api/qc/hang-muc', {
        item: {
          BlmbId: 'MB1',
          Bllmbmc: 'Mẫu bệnh án',
          zklx: '2',
          Name: 'Hạng mục',
          Remark: 'Ghi chú',
          Score: 1,
          czlx: 'insert',
        },
      }),
    actorArgs: [[mrqcApi.submitQcItem as MockFn, 1]],
    blockedStatus: 502,
  },
  {
    name: 'tin-nhan/gui POST',
    handler: tinNhanGuiPost,
    makeReq: (c) =>
      jsonReq(c, '/api/qc/tin-nhan/gui', {
        sendvo: { zyys: 'BS', fknr: 'Nội dung', qxclsj: '2027-01-02', zkrq: '2027-01-02' },
        zyysgh: 'BS1',
      }),
    actorArgs: [[manageApi.sendQcNotice as MockFn, 2]],
    blockedStatus: 502,
  },
];

const ALL_UPSTREAM: MockFn[] = [
  ...Object.values(manageApi),
  ...Object.values(mrqcApi),
  ...Object.values(baseApi),
].filter((v): v is MockFn => typeof v === 'function');

describe('mrqc r71 s1 — userCode trắng/bẩn lùi rygh sạch ở năm route ghi QC', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('BFF_SESSION_SECRET', '');
    (mrqcApi.submitSysConfig as MockFn).mockResolvedValue({ code: 'CFG-R71', updated: 1 } as never);
    (mrqcApi.saveScoreDate as MockFn).mockResolvedValue(true as never);
    (mrqcApi.submitQcItem as MockFn).mockResolvedValue(true as never);
    (manageApi.sendQcNotice as MockFn).mockResolvedValue(['id-r71'] as never);
    (manageApi.modifyApplyApprove as MockFn).mockResolvedValue(true as never);
    (mrqcApi.updateApplyStatus as MockFn).mockResolvedValue(true as never);
    (baseApi.resolveOperatorDepartmentCode as MockFn).mockResolvedValue('K01' as never);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('helper: userCode sạch thắng, đệm hai đầu bị bỏ, không lùi rygh', () => {
    expect(resolveWriteActorCode({ userCode: '  QC-71  ', rygh: 'RY-71' } as never)).toBe('QC-71');
    expect(resolveWriteActorCode({ userCode: '000000', rygh: null } as never)).toBe('000000');
  });

  it('helper: userCode trắng/toàn vô hình/bẩn giữa chuỗi/sai kiểu lùi rygh sạch đã chuẩn hóa', () => {
    for (const userCode of ['', '   ', '\u200b\ufeff', 'QC\u200b71', 'QC\u000171', null, undefined, 123]) {
      expect(
        resolveWriteActorCode({ userCode, rygh: '  RY-71  ' } as never),
        `userCode=${String(userCode)}`,
      ).toBe('RY-71');
    }
  });

  it('helper: cả hai trắng/bẩn/sai kiểu fail-closed ném lỗi phiên thiếu mã người thao tác', () => {
    for (const operator of [
      { userCode: '', rygh: '   ' },
      { userCode: '\u200b', rygh: null },
      { userCode: 'QC\u200b71', rygh: 'RY\u200b71' },
      { userCode: null, rygh: undefined },
      { userCode: 123, rygh: 456 },
    ]) {
      expect(() => resolveWriteActorCode(operator as never)).toThrow(
        'Phiên đăng nhập thiếu mã người thao tác',
      );
    }
  });

  it('route: userCode trắng/toàn vô hình không chặn rygh thật ở cả năm route ghi', async () => {
    for (const userCode of ['   ', '\u200b']) {
      for (const c of CASES) {
        vi.clearAllMocks();
        const s = createSession({ ...BASE_OPERATOR, userCode, rygh: '  RY-R71  ' } as never);
        const res = await c.handler(c.makeReq(s.id));
        expect(res.status, `${c.name} userCode=${JSON.stringify(userCode)}`).toBe(200);
        for (const [fn, argIdx] of c.actorArgs) {
          expect(fn, c.name).toHaveBeenCalled();
          expect(fn.mock.calls[0][argIdx], c.name).toBe('RY-R71');
        }
      }
    }
  });

  it('route: userCode thật kẹp đệm vẫn thắng rygh, mã sạch giữ nguyên văn', async () => {
    for (const c of CASES) {
      vi.clearAllMocks();
      const s = createSession({ ...BASE_OPERATOR, userCode: '  000000  ' } as never);
      const res = await c.handler(c.makeReq(s.id));
      expect(res.status, c.name).toBe(200);
      for (const [fn, argIdx] of c.actorArgs) {
        expect(fn.mock.calls[0][argIdx], c.name).toBe('000000');
      }
    }
  });

  it('route: cả hai trắng/toàn vô hình bị chặn trước mọi upstream, phe-duyet 409 còn lại 502', async () => {
    for (const c of CASES) {
      vi.clearAllMocks();
      const s = createSession({ ...BASE_OPERATOR, userCode: '   ', rygh: '\u200b' } as never);
      const res = await c.handler(c.makeReq(s.id));
      expect(res.status, c.name).toBe(c.blockedStatus);
      for (const fn of ALL_UPSTREAM) {
        expect(fn, c.name).not.toHaveBeenCalled();
      }
    }
  });
});
