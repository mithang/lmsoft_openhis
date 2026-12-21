import { describe, expect, it } from 'vitest';
import { EmrTemplateContentSchema, EmrTemplateSchema } from '@/lib/emr-api';

/**
 * dot-2270 partial-fix222 (verify262): field-level template residual
 * dot-2267/2269 (template {} còn qua). Spec .NET trực tiếp:
 * GetTemplateContent (EmrController.cs:538, resp.data 571-576
 * template=mb) trả nguyên BlmblbEntity ([SugarTable("bl_mblb")],
 * 25 property, không [Required]/[JsonIgnore]/kế thừa —
 * BlmblbEntity.cs:11-130), serialize mặc định
 * JsonConvert.SerializeObject (ApiControllerBase.cs:166, không
 * IgnoreNull/ContractResolver) nên mọi khóa luôn có mặt. Id khớp
 * Require(mbbh) (543) + FindEntity Id==mbbh (544-545), OrganizeId
 * khớp Org(req) không rỗng (187-192) hoặc "*" (545), zt khớp "1"
 * (545): cả ba chuỗi không rỗng (không chốt literal vì SQL bỏ
 * khoảng trắng cuối). CreateTime DateTime -> chuỗi; mbqx/Isempty/
 * LoadWay int?; LastModifyTime DateTime?; string còn lại nullable
 * — null/'' rỗng thật giữ nguyên.
 */
export const TEMPLATE = {
  Id: 't1', OrganizeId: '*', mbqx: 0, mbbm: null, mbmc: 'Mẫu bệnh án',
  bllxId: null, bllxmc: null, ksbm: null, ysgh: null, mblj: null,
  py: null, Isempty: 1, Memo: null, CreateTime: '2026-12-15T10:00:00',
  CreatorCode: null, LastModifyTime: null, LastModifierCode: null,
  zt: '1', bllx: null, IsYB: null, Ybbm: null, mzbz: null,
  EnableDataLoad: null, DataSource: null, LoadWay: null,
};

describe('dot-2270 emr template field-level fail-closed', () => {
  it('template đủ 25 khóa, null/rỗng thật giữ nguyên, khóa thừa qua', () => {
    expect(EmrTemplateSchema.parse(TEMPLATE)).toEqual(TEMPLATE);
    expect(EmrTemplateSchema.parse({ ...TEMPLATE, extra: 1 })).toMatchObject({ extra: 1 });
    // string nullable không [Required]: '' rỗng thật qua (mblj fallback, bllx nhánh thường)
    expect(EmrTemplateSchema.safeParse({ ...TEMPLATE, mblj: '', bllx: '', mbmc: '' }).success).toBe(true);
    // zt/OrganizeId không chốt literal (SQL bỏ khoảng trắng cuối khi so ==)
    expect(EmrTemplateSchema.safeParse({ ...TEMPLATE, zt: '1 ', OrganizeId: 'org1 ' }).success).toBe(true);
    expect(EmrTemplateContentSchema.parse({ html: '', template: TEMPLATE, pat: null }).html).toBe('');
  });

  it('template {} / thiếu bất kỳ khóa nào fail-closed', () => {
    expect(EmrTemplateSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(TEMPLATE)) {
      const bad: Record<string, unknown> = { ...TEMPLATE };
      delete bad[key];
      expect(EmrTemplateSchema.safeParse(bad).success, key).toBe(false);
    }
    expect(EmrTemplateContentSchema.safeParse({ html: '<p>m</p>', template: {}, pat: null }).success)
      .toBe(false);
  });

  it('sai kiểu/rỗng ở khóa query chứng minh fail-closed', () => {
    for (const bad of [
      { ...TEMPLATE, Id: '' }, { ...TEMPLATE, Id: null }, { ...TEMPLATE, Id: 1 },
      { ...TEMPLATE, OrganizeId: '' }, { ...TEMPLATE, OrganizeId: null },
      { ...TEMPLATE, zt: '' }, { ...TEMPLATE, zt: null }, { ...TEMPLATE, zt: 1 },
      { ...TEMPLATE, CreateTime: null }, { ...TEMPLATE, CreateTime: 123 },
      { ...TEMPLATE, mbqx: '0' }, { ...TEMPLATE, Isempty: 0.5 }, { ...TEMPLATE, LoadWay: true },
      { ...TEMPLATE, mbmc: {} }, { ...TEMPLATE, mblj: [] }, { ...TEMPLATE, LastModifyTime: 123 },
      null, [], 't1', 42,
    ]) {
      expect(EmrTemplateSchema.safeParse(bad).success).toBe(false);
    }
  });
});
