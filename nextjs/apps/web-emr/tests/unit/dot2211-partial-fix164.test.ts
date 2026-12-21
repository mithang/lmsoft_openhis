import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EmrPatientFeeSchema } from '@/lib/emr-api';
import { FEE_ITEMS, hasFeeData } from '@/lib/patient-fee';
import { isPatientFeeData, parsePatientFeeResp } from '@/lib/patient-fee-payload';

/**
 * dot-2211 (partial-fix164, verify204): PatientFeeView fee ?? null
 * fail-closed. Spec .NET: EMR.API GetPatientFeeDetail data LUÔN
 * {zyh, source, fee} — zyh echo req đã qua Require, source chỉ
 * 'sett-proc'|'view-fallback', fee đủ 30 khoản BasyVO decimal?
 * (số hữu hạn|null, toàn null = rỗng thật). BFF
 * /api/emr/home?action=fee luôn {ok:true,data,count:1}. Trước đây
 * BFF row() cho null/{} lọt ok:true + client `fee ?? null` nuốt
 * payload lạ thành "chưa có dữ liệu phí (rỗng thật)" giả, source
 * lạ thành nhãn đồng bộ Sett giả.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const MALFORMED = 'Dữ liệu phí bệnh nhân trả về không đúng định dạng';
const emptyFee = () => Object.fromEntries(FEE_ITEMS.map(({ key }) => [key, null]));
const FEE: Record<string, number | null> = { ...emptyFee(), ZFY: 1500000, ZFJE: 300000, XYF: 0 };
const DATA = { zyh: 'ZY1', source: 'sett-proc', fee: FEE };

describe('dot-2211 parsePatientFeeResp', () => {
  it('rỗng thật fee đủ khoản toàn null giữ nguyên, hasFeeData false', () => {
    const data = { zyh: 'ZY1', source: 'view-fallback', fee: emptyFee() };
    expect(parsePatientFeeResp({ ok: true, data, count: 1 }))
      .toEqual({ ok: true, data });
    expect(hasFeeData(data.fee)).toBe(false);
  });

  it('phí thật cả 2 source, khoản null/0 giữ nguyên, trường phụ giữ hợp lệ', () => {
    expect(parsePatientFeeResp({ ok: true, data: DATA, count: 1 }))
      .toEqual({ ok: true, data: DATA });
    const fallback = { ...DATA, source: 'view-fallback', legacyExtra: { x: 1 } };
    expect(parsePatientFeeResp({ ok: true, data: fallback, count: 1 }).ok).toBe(true);
    expect(hasFeeData(FEE)).toBe(true);
  });

  it('payload lạ -> lỗi tường minh, không thành rỗng phí giả', () => {
    const { QTF: _drop, ...missingOne } = FEE;
    const bad: unknown[] = [
      null, 'x', 1, [], {},
      { ok: true, count: 1 },
      { ok: true, data: null, count: 1 },
      { ok: true, data: [], count: 1 },
      { ok: true, data: 'ZY1', count: 1 },
      { ok: true, data: {}, count: 1 },
      // zyh luôn echo req đã qua Require: thiếu/rỗng/sai kiểu = lạ.
      { ok: true, data: { source: 'sett-proc', fee: FEE }, count: 1 },
      { ok: true, data: { ...DATA, zyh: null }, count: 1 },
      { ok: true, data: { ...DATA, zyh: '  ' }, count: 1 },
      { ok: true, data: { ...DATA, zyh: 42 }, count: 1 },
      // source chỉ sett-proc/view-fallback: thiếu/lạ không suy nhãn giả.
      { ok: true, data: { zyh: 'ZY1', fee: FEE }, count: 1 },
      { ok: true, data: { ...DATA, source: null }, count: 1 },
      { ok: true, data: { ...DATA, source: 'sett' }, count: 1 },
      { ok: true, data: { ...DATA, source: true }, count: 1 },
      // fee luôn object đủ 30 khoản: thiếu/null/mảng/chuỗi = lạ.
      { ok: true, data: { zyh: 'ZY1', source: 'sett-proc' }, count: 1 },
      { ok: true, data: { ...DATA, fee: null }, count: 1 },
      { ok: true, data: { ...DATA, fee: [] }, count: 1 },
      { ok: true, data: { ...DATA, fee: 'fee' }, count: 1 },
      { ok: true, data: { ...DATA, fee: {} }, count: 1 },
      { ok: true, data: { ...DATA, fee: missingOne }, count: 1 },
      // Khoản decimal? sai kiểu: chuỗi số/bool/mảng/object/Infinity/NaN.
      { ok: true, data: { ...DATA, fee: { ...FEE, ZFY: '1500000' } }, count: 1 },
      { ok: true, data: { ...DATA, fee: { ...FEE, ZFJE: true } }, count: 1 },
      { ok: true, data: { ...DATA, fee: { ...FEE, XYF: [0] } }, count: 1 },
      { ok: true, data: { ...DATA, fee: { ...FEE, HLF: { x: 1 } } }, count: 1 },
      { ok: true, data: { ...DATA, fee: { ...FEE, QTF: Number.POSITIVE_INFINITY } }, count: 1 },
      { ok: true, data: { ...DATA, fee: { ...FEE, QTF: Number.NaN } }, count: 1 },
      // count route luôn gửi 1 cho object {zyh,source,fee}: lệch = lạ.
      { ok: true, data: DATA },
      { ok: true, data: DATA, count: 0 },
      { ok: true, data: DATA, count: 2 },
      { ok: true, data: DATA, count: '1' },
      { ok: 'true', data: DATA, count: 1 },
    ];
    for (const json of bad) {
      expect(parsePatientFeeResp(json), JSON.stringify(json))
        .toEqual({ ok: false, error: MALFORMED });
    }
  });

  it('ok:false giữ lỗi BFF, thiếu error -> không rõ', () => {
    expect(parsePatientFeeResp({ ok: false, error: ' Phiên hết hạn ' }))
      .toEqual({ ok: false, error: 'Phiên hết hạn' });
    expect(parsePatientFeeResp({ ok: false }))
      .toEqual({ ok: false, error: 'không rõ' });
    expect(parsePatientFeeResp({ ok: false, error: 502 }))
      .toEqual({ ok: false, error: 'không rõ' });
  });

  it('isPatientFeeData + schema BFF dùng chung, không lọc lặng', () => {
    expect(isPatientFeeData(DATA)).toBe(true);
    expect(isPatientFeeData({ ...DATA, fee: emptyFee() })).toBe(true);
    expect(isPatientFeeData(null)).toBe(false);
    expect(isPatientFeeData({})).toBe(false);
    expect(isPatientFeeData({ ...DATA, fee: null })).toBe(false);
    expect(EmrPatientFeeSchema.parse(DATA)).toEqual(DATA);
    expect(EmrPatientFeeSchema.safeParse(null).success).toBe(false);
    expect(EmrPatientFeeSchema.safeParse({}).success).toBe(false);
    expect(EmrPatientFeeSchema.safeParse({ ...DATA, fee: {} }).success).toBe(false);
  });

  it('BFF schema riêng + client không còn fee ?? null giả', () => {
    const api = read('src/lib/emr-api.ts');
    expect(api).toContain('z.custom<PatientFeeData>(isPatientFeeData');
    expect(api).toContain(
      "callEmr('GetPatientFeeDetail', { zyh }, ctx, EmrPatientFeeSchema)",
    );
    expect(api).not.toContain("row('GetPatientFeeDetail'");
    const client = read('src/components/PatientFeeViews.tsx');
    expect(client).toContain('parsePatientFeeResp(res)');
    expect(client).not.toContain('(data?.fee as Row | undefined) ?? null');
    expect(client).not.toContain('(res.data as Row | null)');
    // Rỗng thật vẫn hiện câu rỗng thật; BHYT (cụm dot-2209) giữ nguyên.
    expect(client).toContain('chưa có dữ liệu phí (rỗng thật từ hệ thống gốc)');
    expect(client).toContain('parsePatientInsuranceFeeResp(res)');
  });
});
