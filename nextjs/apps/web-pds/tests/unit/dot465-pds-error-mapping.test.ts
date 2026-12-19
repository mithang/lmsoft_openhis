import { describe, expect, it } from 'vitest';
import { ParityError, unwrapParityEnvelope } from '@/lib/pds-parity';

/**
 * dot-465 — khóa error mapping phát/trả thuốc nội trú (DispensingDrugs,
 * ExecuteReturnDrugV2, ApplyNoSendDrugs, ApplyNoReturnDrugs đi qua
 * StockActionPanel -> BFF /api/pds/parity -> callParity):
 * UI không báo thành công giả, sub_msg không bị mất.
 * Chưa chạy trong vòng này (cổng tài nguyên đóng) — queued cho controller.
 */
describe('dot-465 unwrapParityEnvelope', () => {
  it('thành công thật: HTTP 200 + code 10000 trả data (fyid/số phiếu/true)', () => {
    expect(unwrapParityEnvelope(200, { code: 10000, data: 'FY001' })).toBe('FY001');
    expect(unwrapParityEnvelope(200, { code: 10000, data: true })).toBe(true);
    expect(unwrapParityEnvelope(200, { code: 10000, data: null })).toBeNull();
  });

  it('lỗi nghiệp vụ HTTP 200 + code 40004 giữ nguyên sub_msg', () => {
    try {
      unwrapParityEnvelope(200, {
        code: 40004,
        sub_code: 'FAILED',
        sub_msg: 'Tồn kho không đủ để phát thuốc',
        data: null,
      });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ParityError);
      expect((e as ParityError).message).toBe('Tồn kho không đủ để phát thuốc');
      expect((e as ParityError).code).toBe('FAILED');
    }
  });

  it('envelope kèm HTTP lỗi vẫn giữ sub_msg, không chỉ báo mã HTTP', () => {
    expect(() =>
      unwrapParityEnvelope(500, {
        code: 20000,
        sub_code: 'INTERNAL_SERVER_ERROR',
        sub_msg: 'CIS API không trả dữ liệu',
      }),
    ).toThrowError('CIS API không trả dữ liệu');
  });

  it('HTTP lỗi không envelope -> báo mã HTTP; code 10000 kèm HTTP lỗi vẫn là lỗi', () => {
    expect(() => unwrapParityEnvelope(502, null)).toThrowError('API gốc trả HTTP 502');
    expect(() => unwrapParityEnvelope(500, { code: 10000, data: true })).toThrowError(
      'API gốc trả HTTP 500',
    );
  });

  it('body không phải envelope / thiếu code -> ném lỗi, không thành công giả', () => {
    expect(() => unwrapParityEnvelope(200, null)).toThrowError('không hợp lệ');
    expect(() => unwrapParityEnvelope(200, 'ok')).toThrowError('không hợp lệ');
    expect(() => unwrapParityEnvelope(200, { data: true })).toThrowError('không rõ');
  });

  it('sub_msg rỗng/khoảng trắng lùi về msg, rồi mới tới mã lỗi', () => {
    expect(() =>
      unwrapParityEnvelope(200, { code: 40004, sub_msg: '   ', msg: 'Trả thuốc thất bại' }),
    ).toThrowError('Trả thuốc thất bại');
    expect(() => unwrapParityEnvelope(200, { code: 40004, sub_msg: '', msg: null })).toThrowError(
      'API gốc lỗi mã 40004',
    );
  });
});
