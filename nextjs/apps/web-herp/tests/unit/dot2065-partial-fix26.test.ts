import { describe, expect, it } from 'vitest';
import { wrapHerpParamPayload } from '@/lib/herp-actions';
import { buildHerpEnvelope, herpEnvelopeFormEntries, type HerpIdentity } from '@/lib/herp-api';

/** dot-2065 (verify60 residual): wrapYyQueryPayload yy/main + envelope upload herp-api. */
const identity: HerpIdentity = {
  userCode: '000000', rygh: '000000', userName: 'Quan tri',
  deptCode: 'KS01', deptName: 'Khoa 1', staffId: 'S1', warehouseId: 'KF1',
};

describe('dot-2065 herp YyQuery/envelope guard', () => {
  it('yy mảng/bool/object/Infinity không thành mã YY giả, không bọc main', () => {
    for (const yy of [['151'], true, { code: '151' }, Infinity, NaN, 'Infinity']) {
      const out = wrapHerpParamPayload('YyQuery', { yy, QYBM: 'QY1' });
      expect(out.main).toBeUndefined();
      expect(out.QYBM).toBe('QY1');
    }
  });

  it('yy số hữu hạn / YY151 / đệm khoảng trắng vẫn bọc main, ngày bỏ gạch', () => {
    for (const yy of [151, 'YY151', ' yy151 ']) {
      const out = wrapHerpParamPayload('YyQuery', { yy, QSRQ: '2026-12-01', QYBM: 'QY1' });
      expect(out.main).toEqual({ QSRQ: '20261201', QYBM: 'QY1' });
      expect(out.QYBM).toBeUndefined();
    }
  });

  it('trường main rác bị bỏ, QYBM rác lùi qybm thật, chuỗi thật giữ nguyên văn', () => {
    const out = wrapHerpParamPayload('YyQuery', {
      yy: '164', QYBM: ['QY1'], qybm: 'QY2', QYMC: ' Cong ty A ',
    });
    expect(out.main).toEqual({ QYBM: 'QY2', QYMC: ' Cong ty A ' });
    const junk = wrapHerpParamPayload('YyQuery', {
      yy: '151', QSRQ: ['2026-12-01'], DDLX: true, CGFS: Infinity,
      DJTXF: 'NaN', QYBM: { code: 'QY1' }, CGLX: 2,
    });
    expect(junk.main).toEqual({ CGLX: 2 });
  });

  it('main mảng/chuỗi không phải đã bọc: bọc lại từ phẳng, main object thuần giữ nguyên', () => {
    const out = wrapHerpParamPayload('YyQuery', { yy: '155', main: ['PS1'], PSDBH: 'PS9' });
    expect(out.main).toEqual({ PSDBH: 'PS9' });
    const nested = { PSDBH: 'PS1' };
    expect(wrapHerpParamPayload('YyQuery', { yy: '155', main: nested }).main).toBe(nested);
  });

  it('envelope: identity/organize rác thành rỗng, dept/warehouse payload rác lùi identity', () => {
    const env = buildHerpEnvelope(
      { deptCode: ['KS02'], warehouseId: 'Infinity' },
      'tok123',
      { ...identity, userCode: { x: 1 } as unknown as string, staffId: true as unknown as string },
      ['ORG1'] as unknown as string,
      new Date('2026-12-21T00:00:00Z'),
    );
    expect(env.OrganizeId).toBe('');
    expect(env.userCode).toBe('');
    expect(env.staffId).toBe('');
    expect(env.deptCode).toBe('KS01');
    expect(env.warehouseId).toBe('KF1');
    expect(env.Token).toBe('tok123');
    const ok = buildHerpEnvelope({ deptCode: ' KS02 ' }, 'tok123', identity, 'ORG1');
    expect(ok.deptCode).toBe('KS02');
    expect(ok.OrganizeId).toBe('ORG1');
    expect(ok.userName).toBe('Quan tri');
  });

  it('form entries upload: object/mảng/bool/Infinity thành rỗng, chuỗi/số hữu hạn giữ', () => {
    expect(herpEnvelopeFormEntries({
      AppId: 'His.NextJS', OrganizeId: ['ORG1'], userCode: { x: 1 },
      staffId: true, page: 2, ratio: Infinity, note: 'NaN', empty: null,
    })).toEqual([
      ['AppId', 'His.NextJS'], ['OrganizeId', ''], ['userCode', ''],
      ['staffId', ''], ['page', '2'], ['ratio', ''], ['note', ''], ['empty', ''],
    ]);
  });
});
