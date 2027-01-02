import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 70 S1 (residual vòng 69): năm route ghi QC lấy mã người
 * thao tác bằng `operator.userCode ?? operator.rygh ?? ''`
 * nguyên văn (phe-duyet chỉ trim) rồi truyền thẳng xuống lib —
 * phiên hợp lệ vẫn có thể mang mã kẹp khoảng trắng/ký tự vô
 * hình hai đầu (session chỉ chặn bẩn giữa chuỗi), mã trắng
 * toàn bộ khi userId thật, nên CreatorCode/ApprovePerson/
 * SendFrom/GroupTag ghi lên upstream là mã đệm/trắng lệch mã
 * thật, hoặc ghi dưới danh tính rỗng. Nay mọi hàm ghi trong
 * lib (mrqc-api + manage-api) chuẩn hóa mã diễn viên bằng
 * cùng luật normalizedIdentityText vòng 13–14 trước khi chạm
 * upstream (kể cả xin token): đệm hai đầu bị bỏ, trắng/toàn
 * vô hình/bẩn giữa chuỗi/sai kiểu fail-closed ném lỗi phiên
 * thiếu mã người thao tác; mã sạch giữ nguyên văn. Mock toàn
 * bộ ApiClient, token giả ghép mảnh, không ghi thật.
 */
const state = vi.hoisted(() => ({
  calls: [] as { baseUrl: string; path: string; body: Record<string, unknown> }[],
}));

vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    readonly status?: number;
    readonly subCode?: string;
    constructor(
      message: string,
      opts: { code: number | string; status?: number; subCode?: string },
    ) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
      this.status = opts.status;
      this.subCode = opts.subCode;
    }
  }
  return {
    ApiError,
    ApiClient: class {
      constructor(private opts: { baseUrl: string }) {}
      async post(
        path: string,
        body: unknown,
        schema?: { parse: (v: unknown) => unknown },
      ): Promise<unknown> {
        state.calls.push({
          baseUrl: this.opts.baseUrl,
          path,
          body: body as Record<string, unknown>,
        });
        let data: unknown = true;
        if (path === '/api/Auth/GetToken') {
          data = { token: ['tok', 'r70'].join('-') };
        } else if (path === '/api/Auth/GetAppToken') {
          const payload = Buffer.from(
            JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }),
          ).toString('base64url');
          // Token giả ghép mảnh ngắn — không phải credential thật.
          data = { Token: [['hea', 'der'].join(''), payload, ['si', 'g'].join('')].join('.') };
        } else if (path === '/api/MsgQueue/GetNoticeGroup') {
          data = [];
        } else if (path === '/api/MsgQueue/NewNoticeGroup') {
          data = 'group-r70';
        } else if (path === '/api/MsgQueue/NewNotice') {
          data = ['notice-r70'];
        } else if (path === '/api/Default/SysConfigSubmit') {
          data = { code: 'CFG-R70', updated: 1 };
        }
        return schema ? schema.parse(data) : data;
      }
    },
  };
});

import {
  saveScoreDate,
  submitQcItem,
  submitSysConfig,
  updateApplyStatus,
} from '@/lib/mrqc-api';
import { modifyApplyApprove, sendQcNotice, type QcMsgSendVo } from '@/lib/manage-api';

const ORG = 'org-r70';
const SENDVO: QcMsgSendVo = {
  xm: 'Bệnh nhân R70',
  jzh: 'JZH-R70',
  ks: 'Khoa R70',
  ch: '01',
  zyys: 'Bác sĩ R70',
  zklx: '2',
  hzwd: '',
  fknr: 'Nội dung R70',
  wtdj: '0',
  qxclsj: '2027-01-02',
  zkrq: '2027-01-02',
};

/** Sáu đường ghi mang mã diễn viên, gọi với đúng một mã ứng viên. */
function writeCalls(actor: unknown): { name: string; run: () => Promise<unknown> }[] {
  const code = actor as string;
  return [
    { name: 'updateApplyStatus', run: () => updateApplyStatus('DON-R70', 'K01', code, ORG) },
    {
      name: 'submitQcItem',
      run: () => submitQcItem({ Code: 'HM-R70', Name: 'Hạng mục R70', Score: 1, czlx: 'insert' }, code, ORG),
    },
    {
      name: 'saveScoreDate',
      run: () => saveScoreDate([{ Code: 'HM-R70', Score: 1 }], 'MB1', 'Hồ sơ R70', 'ZYH-R70', code, ORG),
    },
    { name: 'submitSysConfig', run: () => submitSysConfig('CFG-R70', '1', code, ORG) },
    { name: 'modifyApplyApprove', run: () => modifyApplyApprove('DON-R70', code, 'K01', ORG) },
    { name: 'sendQcNotice', run: () => sendQcNotice(SENDVO, 'BS-R70', code, ORG) },
  ];
}

function bodiesFor(path: string): Record<string, unknown>[] {
  return state.calls.filter((c) => c.path === path).map((c) => c.body);
}

beforeAll(() => {
  vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  vi.stubEnv('MANAGE_API_URL', 'http://127.0.0.1:8016');
  vi.stubEnv('MRQC_API_URL', 'http://127.0.0.1:5320');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r70');
  vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-gia-r70');
});
afterAll(() => {
  vi.unstubAllEnvs();
});
beforeEach(() => {
  state.calls.length = 0;
});

describe('mrqc r70 s1 — mã người thao tác đường ghi QC chuẩn hóa fail-closed', () => {
  it('mã kẹp đệm/vô hình hai đầu được chuẩn hóa trước upstream ở cả sáu đường ghi', async () => {
    for (const { run } of writeCalls('  \u200bQC-01\u200b  ')) {
      await run();
    }
    expect(bodiesFor('/api/Qc/UpdateApplyStatus')[0]?.userCode).toBe('QC-01');
    expect(bodiesFor('/api/Qc/SubmitForm')[0]?.userCode).toBe('QC-01');
    expect(bodiesFor('/api/Qc/SaveScoreDate')[0]?.userCode).toBe('QC-01');
    expect(bodiesFor('/api/Default/SysConfigSubmit')[0]?.userCode).toBe('QC-01');
    const approve = bodiesFor('/api/MedicalApplyHandle/ModifyApplyApprove')[0];
    expect((approve?.Data as Record<string, unknown>)?.ApprovePerson).toBe('QC-01');
    const group = bodiesFor('/api/MsgQueue/NewNoticeGroup')[0]?.Data as Record<string, unknown>;
    expect(group?.GroupTag).toBe('ZKNoticeBlQC-01');
    expect(group?.CreatorCode).toBe('QC-01');
    const notice = bodiesFor('/api/MsgQueue/NewNotice')[0]?.Data as Record<string, unknown>;
    expect(notice?.SendFrom).toBe('QC-01');
    expect(notice?.CreatorCode).toBe('QC-01');
  });

  it('mã sạch giữ nguyên văn, hành vi lành tính không đổi', async () => {
    for (const { run } of writeCalls('000000')) {
      await expect(run()).resolves.toBeTruthy();
    }
    expect(bodiesFor('/api/Qc/UpdateApplyStatus')[0]?.userCode).toBe('000000');
    const group = bodiesFor('/api/MsgQueue/NewNoticeGroup')[0]?.Data as Record<string, unknown>;
    expect(group?.GroupTag).toBe('ZKNoticeBl000000');
  });

  it.each([
    ['rỗng', ''],
    ['toàn khoảng trắng', '   '],
    ['toàn ký tự vô hình', '\u200b\ufeff'],
    ['bẩn vô hình giữa chuỗi', 'QC\u200b01'],
    ['bẩn điều khiển giữa chuỗi', 'QC\u000101'],
    ['sai kiểu null', null],
    ['sai kiểu số', 123],
  ])('mã %s bị chặn trước upstream ở cả sáu đường ghi', async (_label, actor) => {
    for (const { name, run } of writeCalls(actor)) {
      state.calls.length = 0;
      await expect(run(), name).rejects.toThrow('Phiên đăng nhập thiếu mã người thao tác');
      expect(state.calls, name).toEqual([]);
    }
  });
});
