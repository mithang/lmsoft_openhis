import { describe, expect, it } from 'vitest';
import { baseRowSchemaForAction, parseBaseEnvelope } from '@/lib/base-api';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2378 (partial-fix330, verify371): nhóm đồng nhất tiếp theo trong
 * 14 action kind 'row' còn record lỏng của web-base-web (11/25 đã typed
 * dot-2375/2376/2377) — RehabChargeClassification/RehabChargeItem/
 * ChargeCategory/SysChargeItem GetFormJson, port schema web-base-hosp
 * dot-2364/2368 sau đối chiếu spec trực tiếp:
 * - BaseController.RehabProduct.cs: RehabChargeClassification
 *   GetRehabChargeClassificationEntity(Key(r,"sfflId"), Org(r)) repo
 *   FirstOrDefault(OrganizeId==Org && sfflId==key); RehabChargeItem
 *   RehabilitationDmnService.GetRehabChargeItemEntity SQL kf_sfxm.* +
 *   sfflName LEFT JOIN kf_sffl WHERE OrganizeId=@Org AND sfxmId=@key
 *   -> RehabChargeItemVO. PK string không trắng (query equality theo
 *   khóa), OrganizeId không trắng (Org(r) throw khi trắng),
 *   CollectionMethod int non-nullable, duration/px int?,
 *   sfflName null thật khi không khớp join.
 * - BaseController.Settlement.cs: ChargeCategory/SysChargeItem
 *   KeyInt(r) (không khóa -> data null), ScopeOrg="*" đọc entity Base
 *   (xt_sfdl_base/xt_sfxm_Base), còn lại entity thường
 *   (xt_sfdl/xt_sfxm) — hai cặp trùng hệt field, GetForm =
 *   FindEntity(PK) chỉ query PK, không lọc OrganizeId nên OrganizeId
 *   giữ nullable bảo thủ. PK int, ParentId/dllb/duration/dwjls/jjcl/px
 *   int?, dj/zfbl decimal non-nullable hữu hạn (cột DB nullable ->
 *   null map 0), sn/cxjje decimal?, LastYBUploadTime DateTime?.
 * String còn lại null/trắng thật (nullability cột chưa chứng minh,
 * mẫu dot-2235), CreatorCode/LastModifierCode/zt string (zt '0'/null
 * giữ), CreateTime DateTime non-nullable chuỗi không trắng (Newtonsoft
 * không bỏ null nên mọi property luôn có mặt), LastModifyTime
 * DateTime?. Trước sửa record lỏng cho {}/{sfflId:1}/{dlId:"1"}/
 * {zt:1} qua như bản ghi thật; nay typed fail-closed theo action,
 * passthrough field lạ. 10 'row' còn lại giữ record lỏng — residual
 * riêng từng nhóm.
 */

const AUDIT = {
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 1,
};

const VALID: Array<[string, Record<string, unknown>]> = [
  [
    'RehabChargeClassification_GetFormJson',
    {
      sfflId: 'sffl-1',
      OrganizeId: 'org-1',
      Code: 'KF01',
      Name: 'Phân loại phục hồi',
      py: 'PLPH',
      ...AUDIT,
    },
  ],
  [
    'RehabChargeItem_GetFormJson',
    {
      sfxmId: 'kfsfxm-1',
      OrganizeId: 'org-1',
      dw: 'lần',
      CollectionMethod: 1,
      Code: 'KF0101',
      Name: 'Khoản thu phục hồi',
      sfflCode: 'KF01',
      py: 'KTPH',
      duration: null,
      ...AUDIT,
      sfflName: null,
    },
  ],
  [
    'ChargeCategory_GetFormJson',
    {
      dlId: 13,
      dlCode: '13',
      dlmc: 'Nhóm thu phí',
      OrganizeId: '*',
      mzzybz: '0',
      mzprintreportcode: null,
      mzprintbillcode: null,
      py: 'NTP',
      ...AUDIT,
      ParentId: null,
      reportdlcode: null,
      dllb: 2,
      fjCode: '1004',
      fjmc: 'Phí điều trị',
      sn: null,
    },
  ],
  [
    'SysChargeItem_GetFormJson',
    {
      sfxmId: 101,
      sfxmCode: 'SFXM01',
      sfxmmc: 'Hạng mục phí',
      sfdlCode: '13',
      badlCode: null,
      nbdlCode: null,
      OrganizeId: null,
      py: 'HMP',
      dw: 'lần',
      dj: 50000.5,
      flCode: null,
      zfbl: 0,
      zfxz: '1',
      mzzybz: '0',
      ssbz: '1',
      tsbz: '0',
      sfbz: '1',
      ybdm: null,
      wjdm: null,
      CreatorCode: '000000',
      CreateTime: '2026-12-01 08:00:00',
      LastModifyTime: null,
      LastModifierCode: null,
      px: null,
      zt: '0',
      duration: null,
      bz: null,
      dwjls: 1,
      jjcl: 2,
      zxks: null,
      gg: null,
      LastYBUploadTime: null,
      ssdj: null,
      sqlx: null,
      ybbz: '0',
      xnhybdm: null,
      gjybdm: null,
      cxjje: null,
      pzwh: null,
      sccj: null,
      gjybmc: null,
      iswzsame: null,
    },
  ],
];

describe('dot-2378 base-web typed row Rehab/ChargeCategory/SysChargeItem', () => {
  it('cả 4 action khai row, entity đúng spec giữ nguyên kể cả null/zt 0 thật', () => {
    for (const [action, row] of VALID) {
      expect(BASE_READ_ACTIONS[action], action).toBe('row');
      expect(baseRowSchemaForAction(action).parse(row), action).toEqual(row);
    }
    // Legacy: Code/Name/py/zt/CreatorCode null, px null, zt '0',
    // field lạ passthrough.
    const legacy = {
      sfflId: 'sffl-2',
      OrganizeId: 'org-1',
      Code: null,
      Name: '',
      py: null,
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      px: null,
      extraCol: 'x',
    };
    expect(
      baseRowSchemaForAction('RehabChargeClassification_GetFormJson').parse(legacy),
    ).toEqual(legacy);
  });

  it('data lệch spec fail-closed, không qua như bản ghi thật', () => {
    const rehabClass = VALID[0][1];
    const rehabItem = VALID[1][1];
    const category = VALID[2][1];
    const chargeItem = VALID[3][1];
    const bad: Array<[string, unknown]> = [
      ['RehabChargeClassification_GetFormJson', {}],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, sfflId: 1 }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, sfflId: '' }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, sfflId: '  ' }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, sfflId: null }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, OrganizeId: null }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, OrganizeId: ' ' }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, Code: 1 }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, Name: true }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, zt: 1 }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, CreateTime: null }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, CreateTime: '  ' }],
      ['RehabChargeClassification_GetFormJson', { ...rehabClass, px: '1' }],
      // Thiếu field entity luôn serialize (Newtonsoft không bỏ null).
      ['RehabChargeClassification_GetFormJson', { sfflId: 'a', Code: 'KF01' }],
      ['RehabChargeItem_GetFormJson', {}],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, sfxmId: 5 }],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, OrganizeId: null }],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, CollectionMethod: '1' }],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, CollectionMethod: null }],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, CollectionMethod: 1.5 }],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, duration: '30' }],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, sfflName: 3 }],
      ['RehabChargeItem_GetFormJson', { ...rehabItem, zt: 0 }],
      ['ChargeCategory_GetFormJson', {}],
      ['ChargeCategory_GetFormJson', { ...category, dlId: '13' }],
      ['ChargeCategory_GetFormJson', { ...category, dlId: 1.5 }],
      ['ChargeCategory_GetFormJson', { ...category, dlId: null }],
      ['ChargeCategory_GetFormJson', { ...category, dlId: 2147483648 }],
      ['ChargeCategory_GetFormJson', { ...category, OrganizeId: 5 }],
      ['ChargeCategory_GetFormJson', { ...category, ParentId: '1' }],
      ['ChargeCategory_GetFormJson', { ...category, dllb: 1.5 }],
      ['ChargeCategory_GetFormJson', { ...category, sn: '0.1' }],
      ['ChargeCategory_GetFormJson', { ...category, sn: Number.NaN }],
      ['ChargeCategory_GetFormJson', { ...category, zt: true }],
      ['SysChargeItem_GetFormJson', {}],
      ['SysChargeItem_GetFormJson', { ...chargeItem, sfxmId: '101' }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, dj: null }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, dj: '50000' }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, dj: Number.POSITIVE_INFINITY }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, zfbl: null }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, cxjje: '1' }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, duration: 1.5 }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, dwjls: '1' }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, LastYBUploadTime: 5 }],
      ['SysChargeItem_GetFormJson', { ...chargeItem, zt: 1 }],
      ['SysChargeItem_GetFormJson', { sfxmId: 101, sfxmCode: 'SFXM01' }],
    ];
    for (const [action, data] of bad) {
      expect(
        baseRowSchemaForAction(action).safeParse(data).success,
        `${action} ${JSON.stringify(data)}`,
      ).toBe(false);
    }
  });

  it('envelope: data lệch spec BAD_SCHEMA, null/40004 giữ nguyên, row ngoài bảng fail-closed (dot-2382)', () => {
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { dlId: '13' } },
        baseRowSchemaForAction('ChargeCategory_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({ code: 'BAD_SCHEMA' }));
    expect(
      parseBaseEnvelope(
        { code: 10000, data: null },
        baseRowSchemaForAction('SysChargeItem_GetFormJson'),
      ),
    ).toBeNull();
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL', sub_msg: 'Không tìm thấy khoản thu', data: null },
        baseRowSchemaForAction('RehabChargeItem_GetFormJson'),
      ),
    ).toThrowError(
      expect.objectContaining({ code: 40004, message: 'Không tìm thấy khoản thu' }),
    );
    // dot-2382: 25/25 'row' đã typed, action ngoài bảng fail-closed.
    expect(
      baseRowSchemaForAction('Unknown_GetFormJson').safeParse({ Id: 'a1' }).success,
    ).toBe(false);
  });
});
