import { describe, expect, it } from 'vitest';
import {
  EmrMergeContentSchema, EmrRecordContentSchema, EmrRowSchema, EmrTemplateContentSchema,
} from '@/lib/emr-api';
import { BllxDataSchema, BllxTreeDataSchema } from '@/lib/manage-api';
import { BlmbDataSchema } from '@/lib/emr-record';

/**
 * dot-2267 partial-fix219 (verify259): cụm manage-api/emr-record
 * nullish->[] KHÔNG sửa — spec .NET chứng minh null là rỗng thật:
 * MedicalBlDmnService.cs:34-38/53-57/79-83 chỉ gán list khi
 * Count>0, VO MedicalBllxItemVo.cs:14/32/52 List không khởi tạo.
 * Chuyển sang cụm emr-api meta/template (residual kế tiếp cùng
 * mẫu): EmrController.cs GetRecordContent 519-532 luôn
 * {html:chuỗi ReadAllText, meta:MetaOf object}, GetTemplateContent
 * 537-576 luôn {html:chuỗi, template:entity mb không null (546),
 * pat:null hợp lệ khi zyh trống (564)}; serialize mặc định
 * ApiControllerBase.cs:166 giữ khóa null. GetRecordMeta 489-496
 * resp.data=MetaOf luôn object. Payload lệch -> fail-closed thay
 * html ''/meta null giả; rỗng thật ''/pat null giữ nguyên.
 */
describe('dot-2267 emr content/meta fail-closed, bllx/blmb null rỗng thật', () => {
  it('record content hợp lệ giữ nguyên, html rỗng thật qua', () => {
    // dot-2269: meta du 22 khoa MetaOf (rong fail-closed, xem dot2269)
    const meta = { id: 'r1', blid: 'b1', zyh: '01000', blmc: null, blbt: null, bllx: '1', mbId: null, blzt: 0, blrq: null, ysgh: null, ysxm: null, parentId: null, isParent: 0, planStu: null, doctype: 'html', creatorCode: '000000', createTime: '2026-12-15T10:00:00', lastModifierCode: null, lastModifyTime: null, blxtmc_yj: null, isLock: null, lockUserCode: null };
    expect(EmrRecordContentSchema.parse({ html: '<p>x</p>', meta })).toEqual({ html: '<p>x</p>', meta });
    expect(EmrRecordContentSchema.parse({ html: '', meta }).html).toBe('');
  });

  it('record content html/meta lệch spec fail-closed', () => {
    for (const bad of [
      { html: null, meta: { blid: 'b1' } },
      { html: {}, meta: { blid: 'b1' } },
      { html: true, meta: { blid: 'b1' } },
      { html: 42, meta: { blid: 'b1' } },
      { meta: { blid: 'b1' } },
      { html: '<p>x</p>', meta: null },
      { html: '<p>x</p>', meta: 'b1' },
      { html: '<p>x</p>', meta: [{ blid: 'b1' }] },
      { html: '<p>x</p>' },
      null, [], '<p>x</p>',
    ]) {
      expect(EmrRecordContentSchema.safeParse(bad).success).toBe(false);
    }
  });

  // dot-2270: template đủ 25 khóa BlmblbEntity ({} fail-closed, xem dot2270)
  const template = { Id: 't1', OrganizeId: '*', mbqx: 0, mbbm: null, mbmc: 'Mẫu', bllxId: null, bllxmc: null, ksbm: null, ysgh: null, mblj: null, py: null, Isempty: 1, Memo: null, CreateTime: '2026-12-15T10:00:00', CreatorCode: null, LastModifyTime: null, LastModifierCode: null, zt: '1', bllx: null, IsYB: null, Ybbm: null, mzbz: null, EnableDataLoad: null, DataSource: null, LoadWay: null };
  it('template content hợp lệ: pat null/object giữ, html rỗng thật qua', () => {
    expect(EmrTemplateContentSchema.parse({ html: '<p>m</p>', template: template, pat: null }))
      .toEqual({ html: '<p>m</p>', template: template, pat: null });
    expect(EmrTemplateContentSchema.parse({ html: '', template: template, pat: { zyh: '01000' } }).pat)
      .toEqual({ zyh: '01000' });
  });

  it('template content html/template/pat lệch spec fail-closed', () => {
    for (const bad of [
      { html: null, template: template, pat: null },
      { html: {}, template: template, pat: null },
      { template: template, pat: null },
      { html: '<p>m</p>', template: null, pat: null },
      { html: '<p>m</p>', pat: null },
      { html: '<p>m</p>', template: [template], pat: null },
      { html: '<p>m</p>', template: template },
      { html: '<p>m</p>', template: template, pat: '01000' },
      { html: '<p>m</p>', template: template, pat: [{ zyh: '01000' }] },
      null, [],
    ]) {
      expect(EmrTemplateContentSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('GetRecordMeta schema (EmrRowSchema) null/rác fail, object qua', () => {
    expect(EmrRowSchema.parse({ blid: 'b1', blzt: null })).toEqual({ blid: 'b1', blzt: null });
    for (const bad of [null, [], 'b1', 42, true]) {
      expect(EmrRowSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('MergeRecords {html:chuỗi} qua, html rác/thiếu fail-closed', () => {
    expect(EmrMergeContentSchema.parse({ html: '<p>a</p>\n<p>b</p>' }).html).toContain('<p>a</p>');
    for (const bad of [{ html: null }, { html: {} }, {}, null, []]) {
      expect(EmrMergeContentSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('bllx/blmb null là rỗng thật [], thiếu khóa fail từ dot-2271, dòng rác vẫn fail', () => {
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: null }).bllxmbRecord).toEqual([]);
    expect(BllxDataSchema.safeParse({}).success).toBe(false);
    expect(BlmbDataSchema.parse({ blmbRecord: null }).blmbRecord).toEqual([]);
    expect(BllxDataSchema.safeParse({ bllxRecord: 'x' }).success).toBe(false);
    expect(BlmbDataSchema.safeParse({ blmbRecord: [null] }).success).toBe(false);
  });
});
