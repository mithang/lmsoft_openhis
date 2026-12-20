/**
 * dot-1488 — audit cột sao kê mobile vs payload THẬT/gốc Sett
 * (OrderService.cs): OrderQuery = select * order_info; OrderDetailQuery
 * trả {mzList:[...]} / {zyList:[...]} chứ không phải mảng thuần — trước
 * đây schema ép z.array nên đơn thật nào cũng lỗi định dạng (demo 0 đơn
 * nên chưa lộ). Nhãn Việt cho cột thật đã biết nghĩa, cột lạ giữ tên
 * gốc, format tiền/ngày/rỗng giữ nguyên dot-1469/1473.
 */
import {
  columnsOf,
  formatStatementValue,
  getOrderDetailQuery,
  SettApiError,
  statementLabel,
} from '../sett-api';

const fetchMock = jest.fn();

function settResponse(code: number, data: unknown, msg = '') {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, msg, data, sub_code: null, sub_msg: null }),
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
});

/** Dòng mzList đúng cột SQL gốc OrderDetail (đơn ngoại trú). */
const MZ_ROW = {
  OrderNo: 'ORD-20241016-0001',
  mzh: '2410120860003',
  cfh: 'CF0001',
  cfje: 12500.5,
  cfmc: 'Đơn thuốc',
  cflx: '1',
  ksmc: 'Khoa Nội',
  ysmc: 'Bác sĩ A',
  brxz: '0',
  sfxmmc: 'Khám bệnh',
  sfxm: 'KB01',
  cfxmmx: '100000',
};

/** Dòng zyList đúng cột SQL gốc OrderDetail (đơn nội trú, sum je). */
const ZY_ROW = {
  OrderNo: 'ORD-20241016-0002',
  zyh: 'ZY0001',
  dlcode: '04',
  dlmc: 'Phí kiểm tra',
  je: 300000,
};

describe('dot-1488 getOrderDetailQuery hình payload thật {mzList}/{zyList}', () => {
  it('mzList -> rows, body gửi giữ nguyên (không đổi payload)', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, { mzList: [MZ_ROW] }));
    const out = await getOrderDetailQuery('org-1', 'ORD-20241016-0001');
    expect(out).toEqual([MZ_ROW]);
    const call = fetchMock.mock.calls[0];
    expect(call[0]).toBe('http://127.0.0.1:7002/api/OrderCenter/OrderDetailQuery');
    expect(JSON.parse(call[1].body as string)).toEqual({
      AppId: 'Sett',
      OrganizeId: 'org-1',
      methodcode: 'OrderDetailQuery',
      paradata: { OrderNo: 'ORD-20241016-0001' },
    });
  });

  it('zyList -> rows; danh sách rỗng thật -> []', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, { zyList: [ZY_ROW] }));
    await expect(getOrderDetailQuery('org-1', 'ORD-2')).resolves.toEqual([ZY_ROW]);
    fetchMock.mockResolvedValueOnce(settResponse(10000, { mzList: [] }));
    await expect(getOrderDetailQuery('org-1', 'ORD-3')).resolves.toEqual([]);
  });

  it('mảng thuần (fixture/backend cũ) vẫn parse — không phá test dot-50', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, [MZ_ROW]));
    await expect(getOrderDetailQuery('org-1', 'ORD-1')).resolves.toEqual([MZ_ROW]);
  });

  it('object không mzList/zyList -> fail-closed SettApiError, không coi rỗng', async () => {
    fetchMock.mockResolvedValueOnce(settResponse(10000, { khac: [] }));
    await expect(getOrderDetailQuery('org-1', 'ORD-1')).rejects.toBeInstanceOf(SettApiError);
    fetchMock.mockResolvedValueOnce(settResponse(10000, null));
    await expect(getOrderDetailQuery('org-1', 'ORD-1')).rejects.toBeInstanceOf(SettApiError);
  });
});

describe('dot-1488 nhãn cột thật order_info/mzList/zyList', () => {
  it('cột order_info còn thiếu nhãn -> tiếng Việt', () => {
    expect(statementLabel('PayLsh')).toBe('Số giao dịch thanh toán');
    expect(statementLabel('PayerId')).toBe('Người thanh toán');
    expect(statementLabel('PayTime')).toBe('Thời gian thanh toán');
    expect(statementLabel('PayWay')).toBe('Phương thức thanh toán');
    expect(statementLabel('SettTradeNo')).toBe('Số quyết toán nội bộ');
    expect(statementLabel('Memo')).toBe('Ghi chú');
    expect(statementLabel('OrganizeId')).toBe('Mã cơ sở');
    expect(statementLabel('patid')).toBe('Mã bệnh nhân');
    expect(statementLabel('CreatorCode')).toBe('Người tạo');
    expect(statementLabel('CreateTime')).toBe('Ngày tạo');
    expect(statementLabel('LastModifierCode')).toBe('Người sửa đổi cuối');
    expect(statementLabel('LastModifyTime')).toBe('Thời gian sửa đổi cuối');
    expect(statementLabel('zt')).toBe('Trạng thái hiệu lực');
  });

  it('cột mzList/zyList -> tiếng Việt, không phân biệt hoa/thường', () => {
    expect(columnsOf([MZ_ROW]).map(statementLabel)).toEqual([
      'Mã đơn',
      'Số khám',
      'Số đơn',
      'Số tiền',
      'Loại đơn',
      'Mã loại đơn',
      'Khoa',
      'Bác sĩ',
      'Mã đối tượng',
      'Tên hạng mục',
      'Mã hạng mục',
      'Mã đơn thuốc',
    ]);
    expect(columnsOf([ZY_ROW]).map(statementLabel)).toEqual([
      'Mã đơn',
      'Số nội trú',
      'Mã phân loại',
      'Tên phân loại',
      'Số tiền',
    ]);
    expect(statementLabel('MZH')).toBe('Số khám');
    expect(statementLabel('DlCode')).toBe('Mã phân loại');
  });

  it('cột lạ/chưa rõ nghĩa giữ tên gốc (Id, dzId, Extra)', () => {
    expect(statementLabel('Id')).toBe('Id');
    expect(statementLabel('dzId')).toBe('dzId');
    expect(statementLabel('Extra')).toBe('Extra');
  });
});

describe('dot-1488 format tiền/ngày/rỗng nhất quán dot-1469/1473', () => {
  it('tiền decimal JSON number -> vi-VN, không gán đơn vị', () => {
    expect(formatStatementValue(MZ_ROW.cfje)).toBe('12.500,50');
    expect(formatStatementValue(ZY_ROW.je)).toBe('300.000');
    expect(formatStatementValue(0)).toBe('0');
  });

  it('ngày DateTime Newtonsoft dạng "o" (7 số lẻ giây) -> vi-VN', () => {
    expect(formatStatementValue('2024-10-16T10:20:00.0000000')).toBe('10:20:00 16/10/2024');
    expect(formatStatementValue('2024-10-16T10:20:00.1234567')).toBe('10:20:00 16/10/2024');
  });

  it('rỗng/null/object -> —; mã thuần số giữ nguyên', () => {
    expect(formatStatementValue(null)).toBe('—');
    expect(formatStatementValue('')).toBe('—');
    expect(formatStatementValue({ mzList: [] })).toBe('—');
    expect(formatStatementValue('2410120860003')).toBe('2410120860003');
  });
});
