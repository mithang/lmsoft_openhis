import { describe, expect, it } from 'vitest';
import { BusResultSchema, formatDotNetTimestamp, JqGridPageSchema, RequestEnvelopeSchema, ResponseResultCode } from './envelope.js';
import { z } from 'zod';
import { LoginBOSchema } from './auth.js';

describe('envelope', () => {
  it('RequestEnvelope yêu cầu AppId + Timestamp đúng định dạng .NET', () => {
    const schema = RequestEnvelopeSchema(LoginBOSchema);
    const ok = schema.safeParse({
      AppId: 'HIS.BaseAPI',
      Timestamp: formatDotNetTimestamp(new Date('2026-12-11T10:00:00')),
      Data: { Username: '000000', Password: 'md5hex' },
    });
    expect(ok.success).toBe(true);
    expect(schema.safeParse({ AppId: '', Timestamp: '2026-12-11', Data: {} }).success).toBe(false);
  });
  it('BusResult SUCCESS = 10000', () => {
    const parsed = BusResultSchema(z.object({ Id: z.string() })).parse({ code: 10000, msg: '', data: { Id: 'x' } });
    expect(parsed.code).toBe(10000);
    expect(parsed.data?.Id).toBe('x');
  });
  it('BusResult giữ sub_code/sub_msg của ResponseBaseOld (dot-493, không bị strip)', () => {
    const parsed = BusResultSchema(z.object({ Id: z.string() })).parse({
      code: 40004,
      msg: null,
      sub_code: 'TOKEN_IS_REQUIRED',
      sub_msg: 'Token truy cập trống',
      data: null,
    });
    expect(parsed.sub_code).toBe('TOKEN_IS_REQUIRED');
    expect(parsed.sub_msg).toBe('Token truy cập trống');
  });
  it('ResponseResultCode đủ enum ResponseBase.cs (dot-493)', () => {
    expect(ResponseResultCode.FAIL).toBe(40004);
    expect(ResponseResultCode.FAILOfRequestRepeat).toBe(40002);
    expect(ResponseResultCode.FAILOfConfigInit).toBe(400040);
    expect(ResponseResultCode.FAILOfPwdError).toBe(400041);
    expect(ResponseResultCode.FAILOfEmpty).toBe(410001);
    expect(ResponseResultCode.FAILOfExists).toBe(410002);
  });
  it('JqGridPage {rows,total,page,records}', () => {
    const parsed = JqGridPageSchema(z.object({ Id: z.string() })).parse({ rows: [{ Id: '1' }], total: 2, page: 1, records: 17 });
    expect(parsed.records).toBe(17);
    expect(parsed.rows).toHaveLength(1);
  });
});
