import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  BaseApiError,
  BasePagedSchema,
  BaseRowsSchema,
  parseBaseEnvelope,
} from '@/lib/base-api';

/**
 * Vòng 48 S3 — envelope thành công thiếu khóa `data` fail-closed
 * (parseBaseEnvelope trong base-api.ts).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - ResponseBase (Newtouch.HIS.Base.HOSP.API/Envelope/
 *   ApiEnvelope.cs) luôn có thuộc tính data (object), code
 *   SUCCESS = 10000.
 * - CreateResponse/Program.cs dùng Newtonsoft không đặt
 *   NullValueHandling.Ignore nên data=null thật được serialize
 *   tường minh thành khóa "data": null, không bị lược bỏ.
 *
 * Trước vòng này `env.data == null` gộp thiếu khóa data /
 * data=undefined với data=null thật: envelope {code:10000}
 * (trực tiếp hoặc trong busData) trả null bỏ qua dataSchema,
 * hiện rỗng giả thay vì lỗi. Nay thiếu/undefined ném
 * BAD_SCHEMA rõ; data=null tường minh, [] và 0 thật giữ nguyên.
 */

const badSchema = (fn: () => unknown): void => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(BaseApiError);
    expect((e as BaseApiError).code).toBe('BAD_SCHEMA');
    expect((e as Error).message).toBe('Dữ liệu trả về không đúng định dạng');
    return;
  }
  throw new Error('kỳ vọng parseBaseEnvelope ném BAD_SCHEMA');
};

describe('vòng 48 S3 envelope thiếu data fail-closed', () => {
  it('thiếu khóa data (trực tiếp, busData, undefined, kế thừa) đều BAD_SCHEMA', () => {
    badSchema(() => parseBaseEnvelope({ code: 10000 }, BaseRowsSchema));
    badSchema(() =>
      parseBaseEnvelope({ code: 10000, msg: null, sub_code: null }, BasePagedSchema),
    );
    badSchema(() =>
      parseBaseEnvelope(
        { httpStatus: 200, message: 'OK', busData: { code: 10000 } },
        BaseRowsSchema,
      ),
    );
    badSchema(() =>
      parseBaseEnvelope({ code: 10000, data: undefined }, BaseRowsSchema),
    );
    // data chỉ có trên prototype không phải khóa envelope thật.
    const inherited = Object.assign(Object.create({ data: null }), {
      code: 10000,
    });
    badSchema(() => parseBaseEnvelope(inherited, BaseRowsSchema));
  });

  it('data=null tường minh, [] và 0 thật giữ nguyên', () => {
    expect(parseBaseEnvelope({ code: 10000, data: null }, BaseRowsSchema)).toBeNull();
    expect(
      parseBaseEnvelope(
        { httpStatus: 200, busData: { code: 10000, data: null } },
        BasePagedSchema,
      ),
    ).toBeNull();
    expect(parseBaseEnvelope({ code: 10000, data: [] }, BaseRowsSchema)).toEqual([]);
    expect(
      parseBaseEnvelope({ code: 10000, data: 0 }, z.number().int().nonnegative()),
    ).toBe(0);
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { rows: [], total: 0, page: 1, records: 0 } },
        BasePagedSchema,
      ),
    ).toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });

  it('envelope lỗi nghiệp vụ thiếu data vẫn giữ thông điệp gốc, không nuốt lỗi', () => {
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_msg: 'Mã danh mục đã tồn tại' },
        BaseRowsSchema,
      ),
    ).toThrow('Mã danh mục đã tồn tại');
  });
});
