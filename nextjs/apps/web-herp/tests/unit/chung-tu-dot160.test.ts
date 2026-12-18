import { describe, expect, it } from 'vitest';
import {
  buildApprovalPayload,
  buildChungTuPayload,
  chungTuTotal,
  emptyChungTuLine,
  type ChungTuHeader,
  type ChungTuLine,
} from '@/lib/chung-tu';
import { HERP_READ_ACTIONS, HERP_WRITE_ACTIONS } from '@/lib/herp-actions';

const headerIn: ChungTuHeader = { pdh: 'RK001', deliveryNo: 'GH1', crkfs: '1', partnerId: 'gys-1' };
const line = (over: Partial<ChungTuLine> = {}): ChungTuLine => ({
  ...emptyChungTuLine(),
  productId: 'wz-1', wzmc: 'Gạc', sl: '10', unitId: 'dv-1', unitName: 'Hộp',
  ph: 'L1', yxq: '2027-01-01', jj: '1500', lsj: '2000',
  ...over,
});

describe('chung-tu dot-160 payload', () => {
  it('nhập kho nhiều dòng: crkdj.ckbm nhà cung cấp, crkdjmx đủ dòng, không gửi wzmc/pc', () => {
    const r = buildChungTuPayload('in', headerIn, [
      line(),
      line({ productId: 'wz-2', ph: 'L2', pc: 'PC9', sl: '3', jj: '2000' }),
    ]);
    expect(r.errors).toEqual([]);
    expect(r.payload?.crkdj).toEqual({ Pdh: 'RK001', deliveryNo: 'GH1', crkfs: '1', ckbm: 'gys-1' });
    expect(r.payload?.crkdjmx).toHaveLength(2);
    expect(r.payload?.crkdjmx[0]).toMatchObject({ productId: 'wz-1', sl: 10, jj: 1500, yxq: '2027-01-01' });
    expect(r.payload?.crkdjmx[1]).not.toHaveProperty('wzmc');
    expect(r.payload?.crkdjmx[1]).not.toHaveProperty('pc');
  });

  it('xuất kho: crkdj.rkbm kho nhận, dòng giữ pc số mẻ', () => {
    const r = buildChungTuPayload('out', { ...headerIn, pdh: 'CK001', partnerId: 'kf-2' }, [
      line({ pc: 'PC9' }),
    ]);
    expect(r.errors).toEqual([]);
    expect(r.payload?.crkdj).toMatchObject({ Pdh: 'CK001', rkbm: 'kf-2' });
    expect(r.payload?.crkdj).not.toHaveProperty('ckbm');
    expect(r.payload?.crkdjmx[0].pc).toBe('PC9');
  });

  it('chặn như gốc: thiếu số phiếu/nhà cung cấp/dòng, deliveryNo > 50, trùng dòng, sl/hạn dùng sai', () => {
    expect(buildChungTuPayload('in', { ...headerIn, pdh: '' }, [line()]).errors.join()).toMatch(/Số phiếu/);
    expect(buildChungTuPayload('in', { ...headerIn, partnerId: '' }, [line()]).errors.join()).toMatch(/nhà cung cấp/);
    expect(buildChungTuPayload('in', headerIn, [emptyChungTuLine()]).errors.join()).toMatch(/thêm thông tin/);
    expect(buildChungTuPayload('in', { ...headerIn, deliveryNo: 'x'.repeat(51) }, [line()]).errors.join()).toMatch(/50/);
    expect(buildChungTuPayload('in', headerIn, [line(), line()]).errors.join()).toMatch(/trùng/);
    expect(buildChungTuPayload('in', headerIn, [line({ sl: '0' })]).errors.join()).toMatch(/số lượng/);
    expect(buildChungTuPayload('in', headerIn, [line({ sl: '1.5' })]).errors.join()).toMatch(/số lượng/);
    expect(buildChungTuPayload('in', headerIn, [line({ yxq: '' })]).errors.join()).toMatch(/hạn dùng/);
  });

  it('dot-351: chặn giá âm và hệ số quy đổi sai, không ép lặng thành 1', () => {
    for (const over of [{ jj: '-1' }, { lsj: '-1' }]) {
      const r = buildChungTuPayload('in', headerIn, [line(over)]);
      expect(r.payload).toBeUndefined();
      expect(r.errors.join()).toMatch(/giá nhập và giá bán lẻ phải là số không âm/);
    }
    for (const zhyz of ['0', '-2', '1.5']) {
      const r = buildChungTuPayload('in', headerIn, [line({ zhyz })]);
      expect(r.payload).toBeUndefined();
      expect(r.errors.join()).toMatch(/hệ số quy đổi phải là số nguyên từ 1/);
    }
    expect(buildChungTuPayload('in', headerIn, [line({ zhyz: '2' })]).payload?.crkdjmx[0].zhyz).toBe(2);
  });

  it('tổng tiền Σ sl×jj, dòng hỏng không tính', () => {
    expect(chungTuTotal([line(), line({ sl: '3', jj: '2000' }), line({ sl: 'x' })])).toBe(21000);
  });

  it('duyệt: dto {djId=crkId, djlx, shzt} đúng BillApprovalDTO, thiếu khóa thì lỗi', () => {
    expect(buildApprovalPayload({ crkId: 42, djlx: 1 }, '1')).toEqual({
      dto: { djId: 42, djlx: 1, shzt: '1' },
    });
    expect(buildApprovalPayload({ crkId: '7', djlx: '2' }, '2')).toEqual({
      dto: { djId: 7, djlx: 2, shzt: '2' },
    });
    expect(buildApprovalPayload({}, '1')).toHaveProperty('error');
  });

  it('allowlist BFF đã có action tạo/lưu tạm/duyệt/sinh số (dot-146)', () => {
    for (const a of ['SaveInStorage', 'TempInStorage', 'SaveOutStorage', 'ReceiptApproval', 'BackToTemporary', 'DeleteTemporaryCrkdj']) {
      expect(HERP_WRITE_ACTIONS[a]).toBeDefined();
    }
    for (const a of ['GenerateRkdh', 'NewCkdh', 'StorageIOMode', 'SupplierSelect', 'ProductList', 'ReceiptMain', 'ReceiptDetail']) {
      expect(HERP_READ_ACTIONS[a]).toBeDefined();
    }
  });
});
