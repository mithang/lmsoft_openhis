import { describe, expect, it } from 'vitest';
import { BaseAckSchema, baseAckError, parseBaseEnvelope } from '@/lib/base-api';

/**
 * dot-2361 (partial-fix313, verify353): spec trực tiếp HOSP.API
 * BaseController — cả 100 action 'ack' trong base-actions.ts đều
 * return Ok(string[, extra]) / OkOrFail(string), tức data luôn là
 * object {message: string, ...extra} (extra: {staffId}/{id});
 * message "" là thành công thật (OkOrFail/Ok("",{id})).
 * Trước đây BaseAckSchema union bool/string/number/record lỏng/null
 * nên data true/"x"/123/{} qua schema và baseAckError coi là thành
 * công — thành công giả khi backend/proxy trả lệch spec.
 */
describe('dot-2361 BaseAckSchema fail-closed theo spec Ok({message})', () => {
  it('ack đúng spec giữ nguyên, kể cả message rỗng và extra id/staffId', () => {
    expect(BaseAckSchema.parse({ message: 'Thao tác thành công.' })).toEqual({
      result: { message: 'Thao tác thành công.' },
    });
    expect(BaseAckSchema.parse({ message: '' })).toEqual({ result: { message: '' } });
    expect(BaseAckSchema.parse({ message: '', id: 42 })).toEqual({
      result: { message: '', id: 42 },
    });
    expect(
      BaseAckSchema.parse({ message: 'Thao tác thành công.', staffId: 'NV01' }),
    ).toEqual({ result: { message: 'Thao tác thành công.', staffId: 'NV01' } });
  });

  it('data lệch spec (bool/chuỗi/số/{}/thiếu/sai kiểu message/mảng) fail-closed', () => {
    for (const bad of [
      true,
      false,
      'Thao tác thành công',
      123,
      {},
      { id: 42 },
      { message: null },
      { message: 123 },
      { message: { text: 'x' } },
      [],
      [{ message: 'x' }],
      null,
    ]) {
      expect(BaseAckSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('envelope 10000 data lệch spec -> BAD_SCHEMA tường minh, không thành công giả', () => {
    for (const bad of [true, 'ok', 1, {}, { message: null }]) {
      expect(() =>
        parseBaseEnvelope({ code: 10000, sub_msg: null, data: bad }, BaseAckSchema),
      ).toThrowError('Dữ liệu trả về không đúng định dạng');
    }
    // data null: parse trả null, baseAckError chặn không xác nhận (giữ nguyên).
    const data = parseBaseEnvelope(
      { code: 10000, sub_msg: null, data: null },
      BaseAckSchema,
    );
    expect(baseAckError('SysNation_SubmitForm', data)).toContain('không thành công');
    // Lỗi nghiệp vụ 40004 giữ sub_msg, không bị schema nuốt.
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_msg: 'Mã đã tồn tại', data: null },
        BaseAckSchema,
      ),
    ).toThrowError('Mã đã tồn tại');
  });
});
