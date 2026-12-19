import { describe, expect, it } from 'vitest';
import { HerpAckSchema, parseHerpEnvelope } from '@/lib/herp-api';

/**
 * dot-461: Herp.API lỗi nghiệp vụ = {code:40004,msg:null,sub_msg:<tiếng
 * Việt>,data:null} (HerpController.Run/Fail). Tạo chứng từ nhiều dòng
 * (SaveInStorage/SaveOutStorage/TempInStorage -> SubmitCrkdj throw Fail
 * khi result non-empty) và duyệt (ReceiptApproval/BackToTemporary throw
 * Fail khi result non-empty) phải throw nguyên sub_msg để BFF trả
 * ok:false/502 và UI hiện lỗi, giữ nguyên dòng — không ack thành công giả,
 * không mất message thành "mã 40004" chung chung.
 */
describe('dot-461 herp document/approval error mapping', () => {
  it('tạo chứng từ lỗi: throw nguyên sub_msg, không trả ack', () => {
    expect(() =>
      parseHerpEnvelope(
        { code: 40004, msg: null, sub_code: null, sub_msg: 'Chi tiết phiếu không được để trống', data: null },
        HerpAckSchema,
      ),
    ).toThrow('Chi tiết phiếu không được để trống');
  });

  it('duyệt chứng từ lỗi: throw nguyên sub_msg của Approval', () => {
    expect(() =>
      parseHerpEnvelope(
        { code: 40004, msg: null, sub_msg: 'Chứng từ đã được duyệt, không thể duyệt lại', data: null },
        HerpAckSchema,
      ),
    ).toThrow('Chứng từ đã được duyệt, không thể duyệt lại');
  });

  it('thiếu sub_msg thì fallback msg, thiếu cả hai thì mã lỗi', () => {
    expect(() => parseHerpEnvelope({ code: 20000, msg: 'Lỗi hệ thống', data: null }, HerpAckSchema)).toThrow(
      'Lỗi hệ thống',
    );
    expect(() => parseHerpEnvelope({ code: 40004, msg: null, sub_msg: '  ', data: null }, HerpAckSchema)).toThrow(
      'Lỗi nghiệp vụ (mã 40004)',
    );
  });

  it('thành công thật code=10000 mới trả ack {result:{message,pdh}}', () => {
    expect(
      parseHerpEnvelope(
        { code: 10000, msg: null, sub_msg: null, data: { message: 'Thao tác thành công', pdh: 'RK001' } },
        HerpAckSchema,
      ),
    ).toEqual({ result: { message: 'Thao tác thành công', pdh: 'RK001' } });
  });

  it('envelope hỏng / data sai schema -> lỗi định dạng, không thành công giả', () => {
    expect(() => parseHerpEnvelope(null, HerpAckSchema)).toThrow('không đúng định dạng');
    expect(() => parseHerpEnvelope({ data: { message: 'x' } }, HerpAckSchema)).toThrow('không đúng định dạng');
    expect(() => parseHerpEnvelope({ code: '10000', data: null }, HerpAckSchema)).toThrow('không đúng định dạng');
  });
});
