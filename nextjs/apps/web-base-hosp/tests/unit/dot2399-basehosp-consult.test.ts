import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  ackMessageFromData,
  buildExpertPayload,
  buildNormalPayload,
  createExpertConsult,
  createNormalConsult,
  deptsFromRows,
  expertsFromRows,
  fetchDepts,
  fetchExperts,
  fetchInitInfo,
  fetchRooms,
  initInfoFromRow,
  roomsFromRows,
  validateZssl,
  type ConsultFetch,
} from '@/app/he-thong/tu-van/consult';

/**
 * dot-2399 (review vòng 7, A045/A049/A050/A052 + A046/A048/A047/A051/
 * A053): phòng khám hệ thống Consult. Gốc Web MVC ConsultController +
 * Views/Consult/{Index,ExpertForm,NormalForm}.cshtml: Index lưới khoa
 * GetDeptList {keyValue} Code/Name + thao tác chuyên gia/thường theo
 * dòng, chọn khoa nạp GetConsultListByDept {ksCode}; ExpertForm
 * checkbox GetExpertListByDept {ksCode} -> CreateExpertConsult
 * {expert csv gh, ksCode}; NormalForm InitConsultInfo {ksCode} ->
 * orgName/ksmc disabled + zssl required -> CreateNormalConsult
 * {ksCode, zssl}. HOSP.API BaseController Consult_* + allowlist BFF
 * đã có nhưng Next chỉ có BaseCrudClient generic (thiếu caller
 * A045/A049/A050/A052, form thường sai trường). Test mock
 * fetch/fixture thuần — không login, không ghi DB thật.
 */

function mockFetch(body: unknown, ok = true, status = 200) {
  const fn = vi.fn(async () => ({
    ok,
    status,
    json: async () => body,
  }));
  return fn as unknown as ConsultFetch & ReturnType<typeof vi.fn>;
}

const deptRow = (Code: unknown, Name: unknown) => ({ Id: 'x', Code, Name, zt: '1' });
const roomRow = (over: Record<string, unknown> = {}) => ({
  zsId: 7,
  zsCode: 'K01zs1',
  zsmc: 'Khoa Nội Phòng khám1',
  ksCode: 'K01',
  ys: null,
  OrganizeId: 'org',
  py: 'K01zs1',
  xh: 1,
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
  ...over,
});
const expertRow = (gh: string, name: string, checkstate: unknown = 1) => ({
  id: gh,
  text: name,
  value: gh,
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate,
  hasChildren: false,
});

describe('dot-2399 deptsFromRows (A049 GetDeptList)', () => {
  it('giữ Code/Name thứ tự gốc, tên trống giữ dòng, trùng Code giữ dòng đầu', () => {
    expect(
      deptsFromRows([deptRow('K01', 'Khoa Nội'), deptRow('K02', null), deptRow('K01', 'Trùng')]),
    ).toEqual([
      { code: 'K01', name: 'Khoa Nội' },
      { code: 'K02', name: '' },
    ]);
    expect(deptsFromRows([])).toEqual([]);
  });

  it('fail-closed: không mảng / thiếu Code / Name sai kiểu', () => {
    expect(() => deptsFromRows(null)).toThrow(/không đúng định dạng/);
    expect(() => deptsFromRows([deptRow('', 'Khoa')])).toThrow(/không đúng định dạng/);
    expect(() => deptsFromRows([deptRow('K01', { x: 1 })])).toThrow(/không đúng định dạng/);
    expect(() => deptsFromRows(['K01'])).toThrow(/không đúng định dạng/);
  });
});

describe('dot-2399 roomsFromRows (A048 GetConsultListByDept)', () => {
  it('map đủ cột lưới gốc zsmc/CreateTime/CreatorCode/zt', () => {
    expect(roomsFromRows([roomRow()])).toEqual([
      {
        zsId: '7',
        zsCode: 'K01zs1',
        zsmc: 'Khoa Nội Phòng khám1',
        ksCode: 'K01',
        ys: '',
        xh: 1,
        zt: '1',
        createTime: '2026-12-01 08:00:00',
        creatorCode: '000000',
      },
    ]);
    expect(roomsFromRows([])).toEqual([]);
  });

  it('fail-closed: thiếu zsId / xh lẻ / field sai kiểu', () => {
    expect(() => roomsFromRows([roomRow({ zsId: null })])).toThrow(/không đúng định dạng/);
    expect(() => roomsFromRows([roomRow({ xh: 1.5 })])).toThrow(/không đúng định dạng/);
    expect(() => roomsFromRows([roomRow({ zsmc: ['x'] })])).toThrow(/không đúng định dạng/);
    expect(() => roomsFromRows({ rows: [] })).toThrow(/không đúng định dạng/);
  });
});

describe('dot-2399 expertsFromRows (A050 GetExpertListByDept)', () => {
  it('Node id=value=gh text=name, trùng gh gộp 1 giữ tên đầu', () => {
    expect(
      // dot-2981: checkstate gốc = Count(trùng gh) nên 2 dòng BS01 đều 2.
      expertsFromRows([expertRow('BS01', 'BS Một', 2), expertRow('BS01', 'BS Một', 2), expertRow('BS02', 'BS Hai')]),
    ).toEqual([
      { gh: 'BS01', name: 'BS Một' },
      { gh: 'BS02', name: 'BS Hai' },
    ]);
    expect(expertsFromRows([])).toEqual([]);
  });

  it('fail-closed: thiếu gh/tên, value lệch id, checkstate hỏng', () => {
    expect(() => expertsFromRows([expertRow('', 'BS')])).toThrow(/không đúng định dạng/);
    expect(() => expertsFromRows([{ ...expertRow('BS01', 'BS'), value: 'BS99' }])).toThrow(
      /không đúng định dạng/,
    );
    expect(() => expertsFromRows([expertRow('BS01', 'BS', 0)])).toThrow(/không đúng định dạng/);
    expect(() => expertsFromRows([expertRow('BS01', 'BS', 'x')])).toThrow(/không đúng định dạng/);
  });
});

describe('dot-2399 initInfoFromRow (A052 InitConsultInfo)', () => {
  it('orgName/ksmc null -> trống, ksCode khớp khoa mở form', () => {
    expect(
      initInfoFromRow({ orgId: 'org1', orgName: null, ksCode: 'K01', ksmc: 'Khoa Nội' }, 'K01'),
    ).toEqual({ orgId: 'org1', orgName: '', ksCode: 'K01', ksmc: 'Khoa Nội' });
  });

  it('fail-closed: orgId trống / ksCode lệch khoa / sai kiểu', () => {
    expect(() => initInfoFromRow({ orgId: '', orgName: 'BV', ksCode: 'K01', ksmc: 'K' }, 'K01')).toThrow(
      /không đúng định dạng/,
    );
    expect(() => initInfoFromRow({ orgId: 'o', orgName: 'BV', ksCode: 'K02', ksmc: 'K' }, 'K01')).toThrow(
      /không đúng định dạng/,
    );
    expect(() => initInfoFromRow(null, 'K01')).toThrow(/không đúng định dạng/);
  });
});

describe('dot-2399 payload tạo (A045/A046)', () => {
  const experts = [
    { gh: 'BS01', name: 'BS Một' },
    { gh: 'BS02', name: 'BS Hai' },
  ];

  it('expert csv theo thứ tự hiển thị, bỏ mã lạ/trùng', () => {
    expect(buildExpertPayload('K01', experts, ['BS02', 'BS01', 'BS02', 'XX'])).toEqual({
      expert: 'BS01,BS02',
      ksCode: 'K01',
    });
  });

  it('chưa tick chuyên gia / thiếu khoa -> lỗi, không gửi ghi rỗng', () => {
    expect(() => buildExpertPayload('K01', experts, [])).toThrow('Vui lòng chọn chuyên gia.');
    expect(() => buildExpertPayload(' ', experts, ['BS01'])).toThrow('Vui lòng chọn khoa.');
  });

  it('zssl nguyên 1..200 (backend chặn ngoài 0..200, 0 là thành công giả)', () => {
    expect(validateZssl('3')).toEqual({ ok: true, value: 3 });
    expect(validateZssl('200')).toEqual({ ok: true, value: 200 });
    for (const bad of ['', '0', '201', '1.5', '-1', 'abc', '1e2']) {
      expect(validateZssl(bad).ok).toBe(false);
    }
    expect(buildNormalPayload('K01', ' 2 ')).toEqual({ ksCode: 'K01', zssl: 2 });
    expect(() => buildNormalPayload('K01', '')).toThrow('Vui lòng nhập số phòng khám.');
  });

  it('ack message: {result:{message}}; hỏng -> chưa xác nhận', () => {
    expect(ackMessageFromData({ result: { message: 'Thao tác thành công.' } })).toBe(
      'Thao tác thành công.',
    );
    expect(ackMessageFromData({ result: { message: '' } })).toBe('Thao tác thành công.');
    expect(() => ackMessageFromData({ result: {} })).toThrow(/Chưa xác nhận/);
    expect(() => ackMessageFromData(null)).toThrow(/không đúng định dạng|Chưa xác nhận/);
  });
});

describe('dot-2399 gọi BFF /api/base đúng action + param gốc', () => {
  it('fetchDepts GET Consult_GetDeptList keyValue đã trim', async () => {
    const fetchFn = mockFetch({ ok: true, data: [deptRow('K01', 'Khoa Nội')] });
    await expect(fetchDepts(fetchFn, ' Nội ')).resolves.toEqual([
      { code: 'K01', name: 'Khoa Nội' },
    ]);
    expect(fetchFn.mock.calls[0][0]).toContain('action=Consult_GetDeptList');
    expect(fetchFn.mock.calls[0][0]).toContain('keyValue=N%E1%BB%99i');
  });

  it('fetchRooms/fetchExperts/fetchInitInfo GET ksCode; thiếu khoa không gọi', async () => {
    const rooms = mockFetch({ ok: true, data: [] });
    await fetchRooms(rooms, 'K01');
    expect(rooms.mock.calls[0][0]).toContain('action=Consult_GetConsultListByDept');
    expect(rooms.mock.calls[0][0]).toContain('ksCode=K01');

    const experts = mockFetch({ ok: true, data: [] });
    await fetchExperts(experts, 'K01');
    expect(experts.mock.calls[0][0]).toContain('action=Consult_GetExpertListByDept');

    const init = mockFetch({
      ok: true,
      data: { orgId: 'o', orgName: 'BV', ksCode: 'K01', ksmc: 'Khoa Nội' },
    });
    await expect(fetchInitInfo(init, 'K01')).resolves.toMatchObject({ ksmc: 'Khoa Nội' });
    expect(init.mock.calls[0][0]).toContain('action=Consult_InitConsultInfo');

    const never = mockFetch({ ok: true, data: [] });
    await expect(fetchRooms(never, ' ')).rejects.toThrow('Vui lòng chọn khoa.');
    expect(never).not.toHaveBeenCalled();
  });

  it('createExpertConsult POST {action, expert csv, ksCode} trả ack', async () => {
    const fetchFn = mockFetch({ ok: true, data: { result: { message: 'Thao tác thành công.' } } });
    await expect(
      createExpertConsult(fetchFn, 'K01', [{ gh: 'BS01', name: 'BS Một' }], ['BS01']),
    ).resolves.toBe('Thao tác thành công.');
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({
      action: 'Consult_CreateExpertConsult',
      expert: 'BS01',
      ksCode: 'K01',
    });
  });

  it('createNormalConsult POST {action, ksCode, zssl số}; zssl hỏng không gọi', async () => {
    const fetchFn = mockFetch({ ok: true, data: { result: { message: 'Thao tác thành công.' } } });
    await createNormalConsult(fetchFn, 'K01', '2');
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({
      action: 'Consult_CreateNormalConsult',
      ksCode: 'K01',
      zssl: 2,
    });
    const never = mockFetch({ ok: true, data: {} });
    await expect(createNormalConsult(never, 'K01', '0')).rejects.toThrow(/1 đến 200/);
    expect(never).not.toHaveBeenCalled();
  });

  it('BFF lỗi -> ném error tường minh, không rỗng giả', async () => {
    const fetchFn = mockFetch({ ok: false, error: 'Không tìm thấy khoa.' }, false, 400);
    await expect(createNormalConsult(fetchFn, 'K99', '1')).rejects.toThrow('Không tìm thấy khoa.');
  });
});

describe('dot-2399 trang tu-van dùng ConsultClient đúng spec gốc', () => {
  const page = readFileSync(
    join(process.cwd(), 'src/app/he-thong/tu-van/page.tsx'),
    'utf8',
  );
  const client = readFileSync(
    join(process.cwd(), 'src/app/he-thong/tu-van/ConsultClient.tsx'),
    'utf8',
  );

  it('page bỏ BaseCrudClient generic, render ConsultClient', () => {
    expect(page).toContain('ConsultClient');
    expect(page).not.toContain("from '@/components/BaseCrudClient'");
    expect(page).not.toContain('Consult_CreateNormalConsult\', hideEdit');
  });

  it('client có đủ luồng gốc: tìm khoa, 2 thao tác dòng, checkbox chuyên gia, form thường', () => {
    for (const label of [
      'Tên khoa/Mã khoa',
      'Mã khoa',
      'Tên khoa',
      'Phòng khám chuyên gia',
      'Phòng khám thường',
      'Tên phòng khám',
      'Thời gian tạo',
      'Người tạo',
      'Hiệu lực',
      'Tạo phòng khám chuyên gia',
      'Tạo phòng khám thường',
      'Tổ chức',
      'Số phòng khám',
    ]) {
      expect(client).toContain(label);
    }
  });
});
