import { describe, expect, it } from 'vitest';
import {
  BaseApiError,
  parseBaseEnvelope,
  SysNationFormSchema,
} from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 80 S4 web-base-web — residual cấu trúc phi-JSON của
 * quét bí mật bốn client: `seen` toàn cục nuốt chu trình
 * tham chiếu thành dữ liệu sạch (schema qua, caller
 * JSON.stringify/NextResponse.json mới ném TypeError) và
 * đệ quy quét không trần sâu nên payload lồng vài nghìn cấp
 * (JSON upstream thật vẫn parse được) tràn ngăn xếp
 * RangeError thoát safeParse/parseBaseEnvelope thay vì
 * BAD_SCHEMA — ApiClient còn gói RangeError thành NETWORK
 * rồi retry POST. Nay chu trình tổ tiên và lồng quá 512 cấp
 * (khớp trần quét văn bản upstream json-body) là issue
 * fail-closed; tham chiếu dùng chung kiểu DAG (anh em cùng
 * trỏ một object), lồng vừa phải và []/0/null/false thật
 * giữ nguyên.
 */

const nationForm = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  CreatorCode: null,
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: null,
  px: 0,
};
const nation = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  zt: null,
  createTime: '2026-01-01 00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};
const moduleRow = { id: 'm1', name: 'Danh mục', zt: '1', px: 0 };

/** Chuỗi lồng {n:{n:…{leaf:0}}} sâu `depth` cấp, dựng lặp. */
function deepChain(depth: number): Record<string, unknown> {
  let node: Record<string, unknown> = { leaf: 0 };
  for (let i = 0; i < depth; i += 1) node = { n: node };
  return node;
}

describe('vòng 80 S4 chu trình/lồng sâu fail-closed bốn client', () => {
  it('chu trình object/mảng/lồng qua trường lạ đều fail, không qua thành dữ liệu sạch', () => {
    const selfRef: Record<string, unknown> = { ...nation };
    selfRef['self'] = selfRef;
    expect(NationSchema.safeParse(selfRef).success).toBe(false);

    const nested: Record<string, unknown> = { note: 'a' };
    nested['loop'] = nested;
    expect(NationSchema.safeParse({ ...nation, extra: nested }).success).toBe(
      false,
    );
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, extra: nested }).success,
    ).toBe(false);

    const cyclicArray: unknown[] = [];
    cyclicArray.push(cyclicArray);
    expect(
      NationSchema.safeParse({ ...nation, extra: cyclicArray }).success,
    ).toBe(false);

    const cyclicRow: Record<string, unknown> = { ypId: 1 };
    cyclicRow['parent'] = cyclicRow;
    expect(
      MedicinePageSchema.safeParse({ rows: [cyclicRow], total: 1 }).success,
    ).toBe(false);

    const cyclicData: Record<string, unknown> = { ...nationForm };
    cyclicData['self'] = cyclicData;
    expect(() =>
      parseBaseEnvelope({ code: 10000, data: cyclicData }, SysNationFormSchema),
    ).toThrow(BaseApiError);
  });

  it('lồng vài nghìn cấp thành issue/BAD_SCHEMA, không RangeError thoát safeParse', () => {
    const deep = deepChain(5000);
    expect(() => NationSchema.safeParse({ ...nation, extra: deep })).not.toThrow();
    expect(NationSchema.safeParse({ ...nation, extra: deep }).success).toBe(false);
    expect(
      SysModuleRowSchema.safeParse({ ...moduleRow, extra: deep }).success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({ rows: [{ ypId: 1, extra: deep }], total: 1 })
        .success,
    ).toBe(false);
    expect(
      SysNationFormSchema.safeParse({ ...nationForm, extra: deep }).success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { ...nationForm, extra: deep } },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);

    // Mảng lồng mảng sâu cũng chốt theo cùng trần.
    let deepArray: unknown = [];
    for (let i = 0; i < 5000; i += 1) deepArray = [deepArray];
    expect(
      NationSchema.safeParse({ ...nation, extra: deepArray }).success,
    ).toBe(false);
  });

  it('DAG dùng chung/lồng vừa/[]/0/null/false thật giữ nguyên', () => {
    const shared = {
      note: 'thật',
      rows: [] as unknown[],
      zero: 0,
      flag: false,
      nothing: null,
    };
    const parsed = NationSchema.safeParse({
      ...nation,
      extra: shared,
      again: shared,
      list: [shared, shared],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.extra).toEqual(shared);
      expect(parsed.data.again).toEqual(shared);
      expect(parsed.data.list).toEqual([shared, shared]);
    }
    // JSON.stringify được: DAG không phải chu trình.
    expect(() => JSON.stringify(parsed.success ? parsed.data : null)).not.toThrow();

    expect(
      NationSchema.safeParse({ ...nation, extra: deepChain(100) }).success,
    ).toBe(true);
    expect(MedicinePageSchema.safeParse({ rows: [], total: 0 }).success).toBe(
      true,
    );
    expect(
      parseBaseEnvelope({ code: 10000, data: nationForm }, SysNationFormSchema),
    ).toEqual(nationForm);
  });
});
