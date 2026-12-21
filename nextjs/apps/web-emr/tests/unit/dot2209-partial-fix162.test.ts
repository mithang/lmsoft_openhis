import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EmrPatientInsuranceFeeSchema } from '@/lib/emr-api';
import {
  isPatientInsuranceFeeData, parsePatientInsuranceFeeResp,
} from '@/lib/patient-insurance-fee-payload';

/**
 * dot-2209 (partial-fix162): GetPatientInsuranceFee settlements
 * fail-closed. Spec .NET: EMR.API GetPatientInsuranceFee data LUÔN
 * PatInsuranceFeeDto (dto ?? new {zyh}); settlements
 * List<PatSettlementDto> khởi tạo rỗng + service gán ToList() —
 * rỗng thật [], không bao giờ null/thiếu. DTO string nullable;
 * settlement jsnm long, zyts int?, tiền decimal?, ngày DateTime?.
 * BFF /api/emr/home?action=insurance-fee luôn {ok:true,data,count:1}.
 * Trước đây BFF row() cho null/{} lọt ok:true + client
 * Array.isArray(settlements) ? ... : [] nuốt payload lạ thành
 * "chưa có lần quyết toán nào (rỗng thật)" giả.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const MALFORMED = 'Dữ liệu phí BHYT/quyết toán trả về không đúng định dạng';
const SETTLEMENT = {
  jsnm: 123, zyh: 'ZY1', brxz: 'BH', zyts: 5, zje: 1000000,
  zlfy: 800000, zffy: 200000, flzffy: null, jzfy: 800000, xjzf: 0,
  xjzffs: null, fph: 'HD1', jszt: '1', jsxz: null,
  jsksrq: '2026-01-01T00:00:00', jsjsrq: null, sfrq: null,
  CreatorCode: '000000', CreateTime: '2026-01-06T00:00:00',
};
const DTO = {
  zyh: 'ZY1', xm: 'Bệnh nhân A', kh: 'KH1', blh: 'BA1',
  brxz: 'BH', brxzmc: 'BHYT', settlements: [SETTLEMENT],
};

describe('dot-2209 parsePatientInsuranceFeeResp', () => {
  it('rỗng thật settlements [] (chưa quyết toán) giữ nguyên', () => {
    const dto = { zyh: 'ZY1', xm: null, kh: null, blh: null, brxz: null, brxzmc: null, settlements: [] };
    expect(parsePatientInsuranceFeeResp({ ok: true, data: dto, count: 1 }))
      .toEqual({ ok: true, data: dto });
  });

  it('DTO + dòng quyết toán thật, nullable/thiếu/trường phụ giữ hợp lệ', () => {
    expect(parsePatientInsuranceFeeResp({ ok: true, data: DTO, count: 1 }))
      .toEqual({ ok: true, data: DTO });
    const sparse = {
      zyh: 'ZY1', legacyExtra: { x: 1 },
      settlements: [{ jsnm: 1, zje: null, zyts: null, jsksrq: null, extra: [1] }, {}],
    };
    expect(parsePatientInsuranceFeeResp({ ok: true, data: sparse, count: 1 }).ok).toBe(true);
  });

  it('payload lạ -> lỗi tường minh, không thành rỗng quyết toán giả', () => {
    const bad: unknown[] = [
      null, 'x', 1, [], {},
      { ok: true, count: 1 },
      { ok: true, data: null, count: 1 },
      { ok: true, data: [], count: 1 },
      { ok: true, data: 'ZY1', count: 1 },
      // settlements thiếu/null/không phải mảng — invariant DTO luôn List.
      { ok: true, data: { zyh: 'ZY1' }, count: 1 },
      { ok: true, data: { ...DTO, settlements: null }, count: 1 },
      { ok: true, data: { ...DTO, settlements: {} }, count: 1 },
      { ok: true, data: { ...DTO, settlements: 'js' }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [null] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: ['js'] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [[SETTLEMENT]] }, count: 1 },
      // Trường DTO sai kiểu (string nullable theo PatInsuranceFeeDto).
      { ok: true, data: { ...DTO, xm: 42 }, count: 1 },
      { ok: true, data: { ...DTO, kh: { x: 1 } }, count: 1 },
      { ok: true, data: { ...DTO, brxzmc: true }, count: 1 },
      // Trường settlement sai kiểu (long/int?/decimal?/DateTime?/string).
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, jsnm: null }] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, jsnm: '123' }] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, jsnm: 1.5 }] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, zyts: '5' }] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, zje: '1000000' }] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, jzfy: Number.POSITIVE_INFINITY }] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, fph: 42 }] }, count: 1 },
      { ok: true, data: { ...DTO, settlements: [{ ...SETTLEMENT, jsksrq: 123 }] }, count: 1 },
      // count route luôn gửi 1 cho DTO object: thiếu/lệch/sai kiểu = lạ.
      { ok: true, data: DTO },
      { ok: true, data: DTO, count: 0 },
      { ok: true, data: DTO, count: 2 },
      { ok: true, data: DTO, count: '1' },
      { ok: 'true', data: DTO, count: 1 },
    ];
    for (const json of bad) {
      expect(parsePatientInsuranceFeeResp(json), JSON.stringify(json))
        .toEqual({ ok: false, error: MALFORMED });
    }
  });

  it('ok:false giữ lỗi BFF, thiếu error -> không rõ', () => {
    expect(parsePatientInsuranceFeeResp({ ok: false, error: ' Phiên hết hạn ' }))
      .toEqual({ ok: false, error: 'Phiên hết hạn' });
    expect(parsePatientInsuranceFeeResp({ ok: false }))
      .toEqual({ ok: false, error: 'không rõ' });
    expect(parsePatientInsuranceFeeResp({ ok: false, error: 502 }))
      .toEqual({ ok: false, error: 'không rõ' });
  });

  it('isPatientInsuranceFeeData + schema BFF dùng chung, không lọc lặng', () => {
    expect(isPatientInsuranceFeeData(DTO)).toBe(true);
    expect(isPatientInsuranceFeeData({ settlements: [] })).toBe(true);
    expect(isPatientInsuranceFeeData(null)).toBe(false);
    expect(isPatientInsuranceFeeData({})).toBe(false);
    expect(isPatientInsuranceFeeData({ settlements: [SETTLEMENT, null] })).toBe(false);
    expect(EmrPatientInsuranceFeeSchema.parse(DTO)).toEqual(DTO);
    expect(EmrPatientInsuranceFeeSchema.safeParse(null).success).toBe(false);
    expect(EmrPatientInsuranceFeeSchema.safeParse({}).success).toBe(false);
    expect(EmrPatientInsuranceFeeSchema.safeParse({ settlements: null }).success).toBe(false);
  });

  it('BFF schema riêng + client không còn settlements ?? [] giả', () => {
    const api = read('src/lib/emr-api.ts');
    expect(api).toContain(
      'z.custom<PatientInsuranceFeeData>(isPatientInsuranceFeeData',
    );
    expect(api).toContain(
      "callEmr('GetPatientInsuranceFee', { zyh }, ctx, EmrPatientInsuranceFeeSchema)",
    );
    expect(api).not.toContain("row('GetPatientInsuranceFee'");
    const client = read('src/components/PatientFeeViews.tsx');
    expect(client).toContain('parsePatientInsuranceFeeResp(res)');
    expect(client).not.toContain('Array.isArray(data?.settlements)');
    // Rỗng thật vẫn hiện câu rỗng thật; fee view (cụm khác) giữ nguyên.
    expect(client).toContain('chưa có lần quyết toán nào (rỗng thật từ Sett zy_js)');
    expect(client).toContain("action=fee&zyh=");
  });
});
