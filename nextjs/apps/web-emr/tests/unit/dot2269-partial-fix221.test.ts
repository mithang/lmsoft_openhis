import { describe, expect, it } from 'vitest';
import { EmrRecordContentSchema, EmrRecordMetaSchema } from '@/lib/emr-api';

/**
 * dot-2269 partial-fix221 (verify261): field-level meta residual
 * dot-2267 (meta {} còn qua). Spec .NET trực tiếp: MetaOf
 * (EmrController.cs:457-486) anonymous object 22 khóa cố định,
 * serialize mặc định JsonConvert.SerializeObject
 * (ApiControllerBase.cs:166, không IgnoreNull/ContractResolver)
 * nên mọi khóa luôn có mặt. Kiểu ZymeddocsrelationEntity.cs +
 * medicalRecordVO.cs:21/28/29: id PK string, blid khớp
 * RequireRelation (446-455, Require non-whitespace) nên không
 * rỗng, createTime DateTime -> chuỗi; blzt/isParent/isLock int?;
 * blrq/lastModifyTime DateTime?; string còn lại nullable.
 * Null rỗng thật giữ nguyên; thiếu khóa/sai kiểu fail-closed.
 * Template {} KHÔNG siết vòng này (entity bl_mblb chưa rà
 * [Required] từng field) — residual còn lại.
 */
export const META = {
  id: 'r1', blid: 'b1', zyh: '01000', blmc: 'Bệnh án', blbt: null,
  bllx: '1', mbId: null, blzt: 0, blrq: '2026-12-15T09:00:00',
  ysgh: null, ysxm: null, parentId: null, isParent: 0,
  planStu: null, doctype: 'html', creatorCode: '000000',
  createTime: '2026-12-15T10:00:00', lastModifierCode: null,
  lastModifyTime: null, blxtmc_yj: null, isLock: null,
  lockUserCode: null,
};

describe('dot-2269 emr meta field-level fail-closed', () => {
  it('meta đủ 22 khóa, null rỗng thật giữ nguyên, khóa thừa qua', () => {
    expect(EmrRecordMetaSchema.parse(META)).toEqual(META);
    expect(EmrRecordMetaSchema.parse({ ...META, extra: 1 })).toMatchObject({ extra: 1 });
    expect(EmrRecordContentSchema.parse({ html: '', meta: META }).html).toBe('');
    // id rỗng vẫn qua (chỉ chứng minh PK string, không chứng minh non-empty)
    expect(EmrRecordMetaSchema.safeParse({ ...META, id: '' }).success).toBe(true);
  });

  it('meta {} / thiếu bất kỳ khóa nào fail-closed', () => {
    expect(EmrRecordMetaSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(META)) {
      const bad: Record<string, unknown> = { ...META };
      delete bad[key];
      expect(EmrRecordMetaSchema.safeParse(bad).success, key).toBe(false);
    }
    expect(EmrRecordContentSchema.safeParse({ html: '<p>x</p>', meta: {} }).success).toBe(false);
  });

  it('sai kiểu theo entity/VO fail-closed', () => {
    for (const bad of [
      { ...META, id: null }, { ...META, id: 1 },
      { ...META, blid: '' }, { ...META, blid: null },
      { ...META, createTime: null }, { ...META, createTime: 123 },
      { ...META, blzt: '0' }, { ...META, blzt: 0.5 }, { ...META, blzt: true },
      { ...META, isParent: '1' }, { ...META, isLock: '0' },
      { ...META, zyh: 1000 }, { ...META, blmc: {} }, { ...META, blrq: 123 },
      { ...META, lastModifyTime: [] }, { ...META, blxtmc_yj: false },
      null, [], 'b1', 42,
    ]) {
      expect(EmrRecordMetaSchema.safeParse(bad).success).toBe(false);
    }
  });
});
