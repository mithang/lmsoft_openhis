import { describe, expect, it } from 'vitest';
import { SysUserRowSchema } from '@/lib/users';
import { InHosPatientRowSchema, RegRecordRowSchema, RegistrationRowSchema } from '@/lib/settapi';
import { PatiAreaSchema } from '@/lib/admin-ops';

/**
 * dot-2076 partial-fix37: optBool naive + inline zod nullable còn sót
 * (residual verify71). Bool .NET thật + cờ vendor 1/0 giữ semantics;
 * 'true'/'false'/Infinity/NaN/object/mảng -> null (không rõ), không
 * ném vỡ danh sách, không thành cờ/mã/tổng giả. Null/thiếu giữ nguyên.
 */
describe('dot-2076 sett optBool + inline nullable guard', () => {
  it('locked bool/1/0 giữ, rác thành null', () => {
    expect(SysUserRowSchema.parse({ locked: true }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: false }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: 1 }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: '0' }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: null }).locked).toBeNull();
    expect(SysUserRowSchema.parse({}).locked).toBeUndefined();
    for (const bad of ['true', 'false', Infinity, NaN, 2, {}, [true]]) {
      expect(SysUserRowSchema.parse({ locked: bad }).locked).toBeNull();
    }
  });
  it('dòng BN mã số thành chuỗi, bool/object/Infinity thành null', () => {
    expect(RegistrationRowSchema.parse({ mzh: 123, brxm: 'BN A', zjh: {}, queno: Infinity }))
      .toMatchObject({ mzh: '123', brxm: 'BN A', zjh: null, queno: null });
    expect(RegRecordRowSchema.parse({ mzh: 'M1', xm: true, ghf: 5000, zlf: 'x' }))
      .toMatchObject({ mzh: 'M1', xm: null, ghf: 5000, zlf: null });
    expect(InHosPatientRowSchema.parse({ zyh: 99, xm: 'BN B', cw: [], zyts: NaN }))
      .toMatchObject({ zyh: '99', xm: 'BN B', cw: null, zyts: null });
    // dot-2301: PatiArea field-level strict — bqId chuoi fail-closed,
    // fixture du NOT NULL giu nguyen.
    const goodArea = { bqId: 3, bqCode: 'BQ1', bqmc: 'Khu 1', organizeId: 'ORG1', py: 'K1', zt: '1' };
    expect(PatiAreaSchema.safeParse({ ...goodArea, bqId: '3' }).success).toBe(false);
    expect(PatiAreaSchema.parse(goodArea).bqId).toBe(3);
  });
});
