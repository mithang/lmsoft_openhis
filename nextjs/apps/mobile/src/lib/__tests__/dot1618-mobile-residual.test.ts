/**
 * dot-1618 — mobile residual chắc chắn sau dot-1609:
 * 1. OrganizeId mọi getter Sett + kh/mzh getOutpatRegRecord gửi nguyên
 *    khoảng trắng quanh (residual dot-1609; khóa nguồn 4 test cũ đã sửa)
 *    -> trim, payload hợp lệ không đổi.
 * 2. Danh tính: assertVerifiedIdentity/saveIdentity/getIdentity giữ
 *    nguyên khoảng trắng quanh; getIdentity trả nguyên JSON đã lưu
 *    (token giả/appId sai kiểu cũng qua) -> chuẩn hoá, token luôn null.
 * 3. checkPwd username toàn khoảng trắng gửi lên server thành lần đăng
 *    nhập sai; getMediUsageList code chưa trim, yplx thập phân/vô cực
 *    ném ZodError tiếng Anh -> trim/chặn tiếng Việt tại client.
 * 4. Chuỗi số hex/binary/octal ("0x10") qua Number() thành tiền/số đếm
 *    giả -> chỉ nhận thập phân, fail-closed '—'/không cộng.
 * 5. zje/dj/sl/je schema number thuần trong khi bookingNumOf đã cộng
 *    chuỗi số -> union string|number, formatMoneyVndFixed nhận chuỗi số.
 * 6. Năm hiển thị < 1000 mất số 0 đầu ("999") -> pad 4 chữ số.
 * KHÔNG đổi payload/query hợp lệ/F-API-01; mã 0 đầu/tiền thật giữ nguyên.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { assertVerifiedIdentity, checkPwd, getMediUsageList } from '../base-api';
import { getIdentity, saveIdentity, SESSION_KEY, type SessionStorage } from '../session';
import {
  BillItemRowSchema,
  BillUnpaidRowSchema,
  billItemsTotal,
  formatCountValue,
  formatDateVi,
  formatInHosDate,
  formatMoneyVndFixed,
  formatMoneyVndValue,
  getBillItemDetail,
  getBillUnpaidByMzh,
  getBookRecords,
  getDoctorSchedule,
  getInHosPatients,
  getOrderDetailQuery,
  getOrderQuery,
  getOutpatRegRecord,
  unpaidTotal,
} from '../sett-api';

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

function settNotFound(bodies: unknown[]) {
  fetchMock.mockImplementation(async (_url: string, opts: { body: string }) => {
    bodies.push(JSON.parse(opts.body));
    return {
      ok: true,
      status: 200,
      json: async () => ({ code: 40004, msg: '', data: null, sub_code: null, sub_msg: null }),
    };
  });
}

describe('dot-1618 OrganizeId/kh/mzh trim mọi getter Sett', () => {
  it('khoảng trắng quanh trim, hợp lệ giữ nguyên body', async () => {
    const bodies: Array<Record<string, unknown>> = [];
    settNotFound(bodies);
    await getOutpatRegRecord(' org-1 ', ' 10000 ', ' 2410120860003 ');
    expect(bodies[0]).toEqual({
      AppId: 'Sett',
      OrganizeId: 'org-1',
      methodcode: 'OutpatRegRecord',
      paradata: { kh: '10000', mzh: '2410120860003' },
    });
    // dot-2384: kh+mzh đều trống là Fail validation của
    // PatientAnonService — guard tại lib ném lỗi rõ, không gửi fetch
    // rồi nuốt 40004 thành [] (lock cũ bodies[1] kh/mzh '' đã bỏ).
    await expect(getOutpatRegRecord('org-1', '   ', undefined)).rejects.toThrow('Thiếu mã tra cứu');
    expect(bodies).toHaveLength(1);
    await getBillUnpaidByMzh(' org-1 ', '2410120860003');
    await getBillItemDetail(' org-1 ', '100000');
    await getDoctorSchedule(' org-1 ', { fromDate: '2026-12-20' });
    await getBookRecords(' org-1 ', { kh: '10000' });
    await getInHosPatients(' org-1 ', '01000');
    await getOrderQuery(' org-1 ', { CardNo: '10000' });
    await getOrderDetailQuery(' org-1 ', 'ORD1');
    for (const b of bodies.slice(2)) expect(b.OrganizeId).toBe('org-1');
    await getOutpatRegRecord('org-1', '10000', '');
    expect(bodies[bodies.length - 1]).toEqual({
      AppId: 'Sett',
      OrganizeId: 'org-1',
      methodcode: 'OutpatRegRecord',
      paradata: { kh: '10000', mzh: '' },
    });
    await expect(getOutpatRegRecord('   ', '10000')).rejects.toThrow('Thiếu mã cơ sở');
  });
});

function memoryStorage(): SessionStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItemAsync: (key) => Promise.resolve(map.get(key) ?? null),
    setItemAsync: (key, value) => {
      map.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key) => {
      map.delete(key);
      return Promise.resolve();
    },
  };
}

describe('dot-1618 danh tính chuẩn hoá trim, token luôn null', () => {
  it('assert/save trim; load chuẩn hoá + token giả không qua', async () => {
    const asserted = assertVerifiedIdentity({
      id: ' u-1 ',
      account: ' 000000 ',
      topOrganizeId: ' org-1 ',
      zt: '1',
    });
    expect([asserted.id, asserted.account, asserted.topOrganizeId, asserted.zt]).toEqual([
      'u-1',
      '000000',
      'org-1',
      '1',
    ]);
    const storage = memoryStorage();
    const saved = await saveIdentity(
      { userId: ' u-1 ', account: ' 000000 ', topOrganizeId: ' org-1 ', appId: ' His.SSO ' },
      storage,
    );
    expect([saved.userId, saved.account, saved.topOrganizeId, saved.appId, saved.token]).toEqual([
      'u-1',
      '000000',
      'org-1',
      'His.SSO',
      null,
    ]);
    storage.map.set(
      SESSION_KEY,
      JSON.stringify({
        userId: ' u-1 ',
        account: ' 000000 ',
        topOrganizeId: ' org-1 ',
        appId: 123,
        verifiedAt: 999,
        token: 'OHIS:fake',
      }),
    );
    const loaded = await getIdentity(storage);
    expect(
      loaded && [loaded.userId, loaded.account, loaded.topOrganizeId, loaded.appId, loaded.verifiedAt, loaded.token],
    ).toEqual(['u-1', '000000', 'org-1', '', '', null]);
  });
});

function baseResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ httpStatus: 200, message: '', busData: { code: 10000, msg: '', data } }),
  };
}

describe('dot-1618 checkPwd/getMediUsageList chuẩn hoá đầu vào', () => {
  it('username trim, toàn khoảng trắng chặn tại client không gọi fetch', async () => {
    const bodies: Array<{ Data: Record<string, unknown> }> = [];
    fetchMock.mockImplementation(async (_url: string, opts: { body: string }) => {
      bodies.push(JSON.parse(opts.body));
      return baseResponse({ id: ' u-1 ', account: '000000', topOrganizeId: ' org-1 ' });
    });
    const user = await checkPwd(' 000000 ', 'mat-khau-gia-trong-test');
    expect(bodies[0]?.Data.Username).toBe('000000');
    expect([user.id, user.topOrganizeId]).toEqual(['u-1', 'org-1']);
    await expect(checkPwd('   ', 'mat-khau-gia-trong-test')).rejects.toThrow('Tên đăng nhập');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('code trim/bỏ rỗng, yplx không nguyên -> lỗi tiếng Việt', async () => {
    const bodies: Array<{ Data: Record<string, unknown> }> = [];
    fetchMock.mockImplementation(async (_url: string, opts: { body: string }) => {
      bodies.push(JSON.parse(opts.body));
      return baseResponse([]);
    });
    await getMediUsageList(' 00001 ', 1);
    expect(bodies[0]?.Data).toEqual({ code: '00001', yplx: 1 });
    await getMediUsageList('   ');
    expect(bodies[1]?.Data).toEqual({});
    await getMediUsageList();
    expect(bodies[2]?.Data).toEqual({});
    await expect(getMediUsageList(undefined, 1.5)).rejects.toThrow('Loại thuốc không hợp lệ');
    await expect(getMediUsageList(undefined, Infinity)).rejects.toThrow('Loại thuốc không hợp lệ');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe('dot-1618 chuỗi số hex/binary/octal fail-closed', () => {
  it('không thành tiền/số đếm giả; thập phân/khoa học giữ nguyên', () => {
    expect(unpaidTotal([{ zje: '0x10' }])).toBe(0);
    expect(unpaidTotal([{ zje: '0b101' }])).toBe(0);
    expect(billItemsTotal([{ je: '0o17' }])).toBe(0);
    expect(unpaidTotal([{ zje: ' 7.5 ' }, { zje: 12.5 }])).toBe(20);
    expect(formatMoneyVndValue('0x10')).toBe('—');
    expect(formatMoneyVndValue('15000')).toBe('15.000 ₫');
    expect(formatMoneyVndValue('1e999')).toBe('—');
    expect(formatCountValue('0x10')).toBe('—');
    expect(formatCountValue('20')).toBe('20');
  });
});

describe('dot-1618 tiền Y028/Y029 chuỗi số qua schema + format cố định', () => {
  it('zje/dj/sl/je chuỗi số parse được; fixed giữ 2 chữ số thập phân', () => {
    expect(BillUnpaidRowSchema.safeParse({ cfnm: 1, zje: '6500' }).success).toBe(true);
    expect(BillItemRowSchema.safeParse({ dj: '6.50', sl: '1', je: '6.50' }).success).toBe(true);
    expect(formatMoneyVndFixed('6.5')).toBe('6,50 ₫');
    expect(formatMoneyVndFixed(6.5)).toBe('6,50 ₫');
    expect(formatMoneyVndFixed('0')).toBe('0,00 ₫');
    expect(formatMoneyVndFixed('0x10')).toBe('—');
    expect(formatMoneyVndFixed(null)).toBe('—');
  });
});

describe('dot-1618 năm hiển thị pad 4 chữ số', () => {
  it('0999 giữ số 0 đầu, ngày thường không đổi', () => {
    expect(formatDateVi('0999-01-02')).toBe('02/01/0999');
    expect(formatInHosDate('0999-01-02')).toBe('02/01/0999');
    expect(formatDateVi('2024-10-12')).toBe('12/10/2024');
  });
});

describe('dot-1618 khóa nguồn', () => {
  it('không còn OrganizeId gửi nguyên/kh-mzh chưa trim/token trả nguyên', () => {
    const sett = readFileSync(join(__dirname, '../sett-api.ts'), 'utf8');
    expect(sett).not.toContain('OrganizeId: organizeId');
    expect(sett).toContain("paradata: { kh: (kh ?? '').trim(), mzh: (mzh ?? '').trim() }");
    expect(sett).toContain('= { PresId: presId.trim() }');
    const session = readFileSync(join(__dirname, '../session.ts'), 'utf8');
    expect(session).not.toContain('return parsed as VerifiedIdentity;');
    expect(session).toContain('token: null,');
  });
});
