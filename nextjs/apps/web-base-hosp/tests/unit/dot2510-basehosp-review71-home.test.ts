import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VisitNumBoSchema } from '@/lib/base-api';
import { normalizeVisitNum, validateVisitNumData } from '@/lib/visit-num';

/**
 * dot-2510 review71 slice Home A077/A079/A080, tiep dot-2458/2473:
 * - A079: fetchVisitNum goi callBase kind 'any' (z.unknown) nen
 *   VisitNumBO chua typed o base-api; normalize chon Pascal lang
 *   khi ca Pascal+camel cung co (producer Newtonsoft chi 1 casing,
 *   hai khoa la payload hong/mao danh), item {num,Num} tuong tu.
 * - A079: identity userCode rong/trang lot backend UserCode(r)=''
 *   roi roi nhanh org thuong (goc opr null -> loi phien), thong ke
 *   theo org khong danh tinh = pham vi gia; root/admin phu thuoc
 *   userCode nen phai guard truoc upstream.
 * - A077: VisitNumChart tin VisitNumData typed tran: months thieu/
 *   trung thang, tong lech sum, so am/le, hasData=false ma co so
 *   deu ve bieu do/bang gia. Can validator runtime fail-closed.
 * - A080: dashboard searchParams q lap (?q=a&q=b) runtime la mang
 *   -> (sp.q).trim crash 500; page vuot tong trang cat slice rong
 *   + "Trang 999/1" + emptyTitle gia du du lieu that co.
 */
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const ok = { OutpatientList: [{ num: 3 }, { num: null }], InpatientList: [{ num: 1 }] };

describe('dot-2510 A079 VisitNumBoSchema typed o base-api', () => {
  it('hop le Pascal/camel, num null, list ngan hon 12', () => {
    expect(VisitNumBoSchema.safeParse(ok).success).toBe(true);
    expect(
      VisitNumBoSchema.safeParse({ outpatientList: [], inpatientList: [{ num: 0 }] }).success,
    ).toBe(true);
  });
  it('lech spec -> fail: thieu list, >12, num chuoi/le/am/bool/thieu, raw rac', () => {
    for (const bad of [
      null, [], 'x', 5, {},
      { OutpatientList: [{ num: 1 }] },
      { OutpatientList: null, InpatientList: [] },
      { OutpatientList: Array.from({ length: 13 }, () => ({ num: 1 })), InpatientList: [] },
      { OutpatientList: [{ num: '3' }], InpatientList: [] },
      { OutpatientList: [{ num: 1.5 }], InpatientList: [] },
      { OutpatientList: [{ num: -1 }], InpatientList: [] },
      { OutpatientList: [{ num: true }], InpatientList: [] },
      { OutpatientList: [{}], InpatientList: [] },
      { OutpatientList: [null], InpatientList: [] },
    ]) {
      expect(VisitNumBoSchema.safeParse(bad).success).toBe(false);
    }
  });
  it('ca Pascal+camel cung co -> fail (khong chon lang mot ben)', () => {
    expect(
      VisitNumBoSchema.safeParse({
        OutpatientList: [{ num: 1 }],
        outpatientList: [{ num: 99 }],
        InpatientList: [],
      }).success,
    ).toBe(false);
    expect(
      VisitNumBoSchema.safeParse({
        OutpatientList: [{ num: 1, Num: 99 }],
        InpatientList: [],
      }).success,
    ).toBe(false);
  });
  it('callBase dang ky typed cho Home_GetVisitNum thay z.unknown tran', () => {
    const api = src('src/lib/base-api.ts');
    expect(api).toContain('Home_GetVisitNum: VisitNumBoSchema');
    expect(api).toContain('BASE_TYPED_ANY_SCHEMAS');
  });
});

describe('dot-2510 A079 normalizeVisitNum alias trung + identity guard', () => {
  it('Pascal+camel cung co -> throw du gia tri giong nhau', () => {
    expect(() =>
      normalizeVisitNum({
        OutpatientList: [{ num: 1 }],
        outpatientList: [{ num: 1 }],
        InpatientList: [],
      }),
    ).toThrow();
    expect(() =>
      normalizeVisitNum({ OutpatientList: [{ num: 1, Num: 1 }], InpatientList: [] }),
    ).toThrow();
  });
  it('fetchVisitNum chan userCode rong/trang truoc upstream, trim identity', () => {
    const lib = src('src/lib/visit-num.ts');
    expect(lib).toContain('identity.userCode.trim()');
    expect(lib).toContain('Phiên đăng nhập thiếu mã người dùng');
  });
});

describe('dot-2510 A077 validateVisitNumData cho chart', () => {
  it('du lieu normalize hop le qua; root pad 0 qua', () => {
    expect(validateVisitNumData(normalizeVisitNum(ok))).not.toBeNull();
    expect(validateVisitNumData(normalizeVisitNum(null))).not.toBeNull();
  });
  it('lech bat bien -> null: thieu/trung thang, tong lech, am/le, hasData gia', () => {
    const good = normalizeVisitNum(ok);
    for (const bad of [
      null, undefined, [], 'x', {},
      { ...good, months: good.months.slice(0, 11) },
      { ...good, months: [...good.months, { month: 13, outpatient: 0, inpatient: 0 }] },
      {
        ...good,
        months: good.months.map((m, i) => (i === 1 ? { ...m, month: 1 } : m)),
      },
      { ...good, outpatientTotal: 999 },
      { ...good, inpatientTotal: -1 },
      {
        ...good,
        months: good.months.map((m, i) => (i === 0 ? { ...m, outpatient: 1.5 } : m)),
        outpatientTotal: 3.5,
      },
      { ...normalizeVisitNum(null), outpatientTotal: 5 },
      { ...good, hasData: 'true' },
    ]) {
      expect(validateVisitNumData(bad)).toBeNull();
    }
  });
  it('chart dung validator, lech thi alert loi thay bieu do gia', () => {
    const chart = src('src/components/VisitNumChart.tsx');
    expect(chart).toContain('validateVisitNumData(rawData)');
  });
});

describe('dot-2510 A080 dashboard searchParams fail-closed', () => {
  it('q khong phai chuoi (mang lap) khong crash; page kep theo tong trang', () => {
    const page = src('src/app/page.tsx');
    expect(page).toContain("typeof sp.q === 'string'");
    expect(page).toContain('effectivePage');
    expect(page).not.toContain('Trang {formatNumber(page)}/{formatNumber(totalPages)}');
  });
});
