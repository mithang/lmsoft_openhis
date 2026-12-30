import { describe, expect, it } from 'vitest';
import { BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { BaseAckSchema, baseAckError, parseBaseEnvelope } from '@/lib/base-api';

/**
 * dot-2374 (partial-fix326, verify366): residual giá trị hơn gợi ý
 * verify365 (export chết web-base-hosp) — web-base-web gọi cùng
 * HOSP.API BaseController nhưng BaseAckSchema vẫn là union lỏng
 * bool/chuỗi/số/record/null của trước dot-2361 (web-base-hosp đã
 * siết ở dot-2361, portal này chưa được port). Đối chiếu spec
 * trực tiếp BaseController*.cs: cả 46 action 'ack' trong
 * BASE_WRITE_ACTIONS đều chỉ return Ok(string[, extra]) (Ok dựng
 * {message: string, ...extra}, extra duy nhất ở nhóm này là {id}
 * của SysMedicine_SubmitKssForm Ok("", {id}); SysMedicine_SubmitForm
 * Ok(msg) với msg chuỗi cảnh báo ủy quyền một phần), không action
 * nào trả bool/chuỗi/số trần. Union lỏng cũ cho data
 * true/"x"/123/{}/{message:123} qua schema và baseAckError coi là
 * thành công (chỉ chặn false/null) — thành công giả cho 46 action
 * ghi khi backend/proxy trả lệch spec. Nay fail-closed như
 * dot-2361: thiếu/sai kiểu message -> BAD_SCHEMA tường minh;
 * message "" và extra giữ nguyên; data null envelope vẫn do
 * baseAckError chặn không xác nhận; lỗi nghiệp vụ 40004 giữ sub_msg.
 */
describe('dot-2374 web-base-web BaseAckSchema fail-closed theo spec Ok({message})', () => {
  it('45 action ack của allowlist ghi (vòng 17 S3 gỡ DeleteForm nhập/xuất ngoài gốc) (khóa số lượng có ý thức)', () => {
    const ack = Object.entries(BASE_WRITE_ACTIONS).filter(([, kind]) => kind === 'ack');
    expect(ack).toHaveLength(45);
  });

  it('ack đúng spec giữ nguyên, kể cả message rỗng và extra id', () => {
    expect(BaseAckSchema.parse({ message: 'Thao tác thành công.' })).toEqual({
      result: { message: 'Thao tác thành công.' },
    });
    expect(BaseAckSchema.parse({ message: '' })).toEqual({ result: { message: '' } });
    // SysMedicine_SubmitKssForm: Ok("", new { id = getId }).
    expect(BaseAckSchema.parse({ message: '', id: 42 })).toEqual({
      result: { message: '', id: 42 },
    });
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
      expect(BaseAckSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('envelope 10000 data lệch spec -> BAD_SCHEMA, không thành công giả', () => {
    for (const bad of [true, 'ok', 1, {}, { message: null }]) {
      expect(() =>
        parseBaseEnvelope({ code: 10000, sub_msg: null, data: bad }, BaseAckSchema),
      ).toThrowError('Dữ liệu trả về không đúng định dạng');
    }
    // data null: parse trả null, baseAckError chặn không xác nhận (giữ nguyên).
    const data = parseBaseEnvelope({ code: 10000, sub_msg: null, data: null }, BaseAckSchema);
    expect(baseAckError('SysNation_SubmitForm', data)).toContain('không thành công');
    // Lỗi nghiệp vụ 40004 giữ sub_msg, không bị schema nuốt.
    expect(() =>
      parseBaseEnvelope({ code: 40004, sub_msg: 'Mã đã tồn tại', data: null }, BaseAckSchema),
    ).toThrowError('Mã đã tồn tại');
  });
});
