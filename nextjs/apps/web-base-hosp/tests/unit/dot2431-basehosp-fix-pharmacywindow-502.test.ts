import { describe, expect, it } from 'vitest';

import { basePagedSchemaForAction } from '@/lib/base-api';

/**
 * dot-2431 fix regression 502 lưới PharmacyWindow sau dot-2429
 * (verify403 web-check vòng 30: BFF PharmacyWindow_
 * GetWindowsInformation 502 desktop+mobile, lưới rỗng, trong khi
 * verify402 trước dot-2429 lưới thật 2 dòng).
 *
 * Nguyên nhân gốc (đối chiếu schema-vs-SQL/VO + DB read-only):
 * schema dot-2429 dùng auditShape bắt buộc key LastModifyTime +
 * LastModifierCode (nullable nhưng phải có mặt). Nhưng HOSP.API
 * đang chạy thật (openhis-core, bin/Release) là snapshot trước
 * dot-1666: PharmacyWindowVO ở đó chỉ có 8 property
 * {yfckId,yfckCode,yfckmc,px,zt,CreatorCode,CreateTime,
 * TopOrganizeId} và SQL PharmacyDmnService.GetPagintionList chỉ
 * SELECT 7 cột (không LastModifierCode/LastModifyTime) —
 * dot-1666 bổ sung 2 field vào VO+SQL ở repo chính nhưng backend
 * chưa redeploy (deploy checklist còn treo). Newtonsoft
 * CreateResponse không bỏ null nên TopOrganizeId:null vẫn có
 * mặt; riêng 2 field audit sửa cuối vắng mặt hoàn toàn trong
 * payload thật -> mọi dòng thật bị schema reject -> BFF 502.
 * DB xt_yfck read-only: 4 dòng, px NULL, zt char '1'/'0',
 * CreateTime/CreatorCode NOT NULL — các field còn lại khớp
 * schema, chỉ 2 key trên thiếu.
 *
 * Fix đúng mức: LastModifyTime/LastModifierCode nullable +
 * optional riêng cho lưới này (backend redeploy dot-1666 thì
 * field có mặt dạng string|null vẫn qua); field cốt lõi vẫn
 * bắt buộc, sai kiểu khi có mặt vẫn fail-closed, không
 * z.any()/passthrough bừa.
 */
const schema = basePagedSchemaForAction('PharmacyWindow_GetWindowsInformation');

// Dòng payload thật dạng core đang chạy (giá trị xt_yfck org lưới
// verify402/403, 8 key — không LastModifierCode/LastModifyTime).
const CORE_ROW = {
  yfckId: 2026,
  yfckCode: '00000001',
  yfckmc: 'Cua so so 1',
  px: null,
  zt: '1',
  CreatorCode: 'kradmin',
  CreateTime: '2020-10-22 11:24:19',
  TopOrganizeId: null,
};

describe('dot2431 lưới PharmacyWindow hết 502 với payload core thật', () => {
  it('dòng core 8 key (thiếu 2 field audit sửa cuối) qua nguyên vẹn', () => {
    expect(
      schema.parse({ rows: [CORE_ROW], total: 1, page: 1, records: 1 }),
    ).toEqual({ rows: [CORE_ROW], total: 1, page: 1, records: 1 });
  });

  it('backend sau dot-1666: 2 field audit có mặt string/null vẫn qua', () => {
    const full = {
      ...CORE_ROW,
      LastModifierCode: '000000',
      LastModifyTime: '2024-06-16 17:42:54',
    };
    const nulls = { ...CORE_ROW, LastModifierCode: null, LastModifyTime: null };
    const oneOnly = { ...CORE_ROW, LastModifyTime: null };
    for (const row of [full, nulls, oneOnly]) {
      expect(
        schema.safeParse({ rows: [row], total: 1, page: 1, records: 1 })
          .success,
        JSON.stringify(row),
      ).toBe(true);
    }
  });

  it('trang rỗng thật giữ nguyên', () => {
    expect(schema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
  });

  it('dòng rác/sai kiểu cốt lõi vẫn fail-closed', () => {
    const bad: unknown[] = [
      [{}],
      [{ ...CORE_ROW, yfckId: '2026' }],
      [{ ...CORE_ROW, yfckId: 1.5 }],
      [{ ...CORE_ROW, yfckmc: 5 }],
      [{ ...CORE_ROW, zt: 1 }],
      [{ ...CORE_ROW, px: 1.5 }],
      [{ ...CORE_ROW, CreateTime: null }],
      [{ ...CORE_ROW, CreateTime: '  ' }],
      // TopOrganizeId có trong VO core (null) — thiếu key vẫn chặn,
      // không nới lỏng thêm field nào ngoài 2 field audit sửa cuối.
      [{ ...CORE_ROW, TopOrganizeId: undefined }],
      // 2 field audit optional nhưng có mặt sai kiểu vẫn chặn.
      [{ ...CORE_ROW, LastModifyTime: 123 }],
      [{ ...CORE_ROW, LastModifierCode: 123 }],
    ];
    for (const rows of bad) {
      expect(
        schema.safeParse({ rows, total: 1, page: 1, records: 1 }).success,
        JSON.stringify(rows),
      ).toBe(false);
    }
  });
});
