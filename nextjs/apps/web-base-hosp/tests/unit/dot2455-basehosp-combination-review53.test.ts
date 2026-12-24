import { describe, expect, it } from 'vitest';
import { basePagedSchemaForAction } from '@/lib/base-api';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2455 review vòng 53 (Combination A021 CatalogComparison/
 * A029 Index/A033 materialIndex/A034 projectIndex + submit liên
 * quan): 4 view gốc chỉ đọc lưới hệ thống phân trang
 * (GetYpxxList/GetClxxList -> Paged(List<SysMedicineVO>),
 * GetXmxxList -> Paged(List<SysChargeItemEntity>),
 * GetMldzxxList -> Paged(List<SysMedicineMldzxxVO> 5 string)) +
 * lưới BHYT mảng trần top 200 (GetYpypxxList ->
 * List<G_yb_ypxxVO> 31 string, GetYbclxxList ->
 * List<G_yb_clxxVO> 13 string + ggxhs double, GetYbxmxxList ->
 * List<G_yb_xmxxVO> 11 string) qua HOSP.API BaseController.Sys2.
 * Newtonsoft không bỏ null nên mọi property VO/entity luôn có
 * mặt; string null/trắng thật giữ nguyên. Cả 7 action còn
 * record lỏng: [{}]/{ypId:"1"}/{ggxhs:"1"} qua BFF như dòng
 * đối mã thật rồi UI hiện cột rỗng giả. Submit SaveYpYb/
 * SaveYpcl/SaveYpxm ghi đối chiếu BHYT ngoài vẫn BLOCKED
 * (API Blocked + không allowlist) — không mở trong vòng này.
 */

const SYS_MEDICINE_STR = [
  'ypCode', 'ypmc', 'TopOrganizeId', 'OrganizeId', 'ypqz', 'yphz', 'spm', 'py',
  'cfdw', 'jldw', 'bzdw', 'mzcldw', 'zxdw', 'zycldw', 'cldw', 'djdw', 'zfxz',
  'dlCode', 'jx', 'ycmc', 'ypbzdm', 'yfbmCode', 'nbdl', 'mzzybz', 'CreatorCode',
  'CreateTime', 'LastModifyTime', 'LastModifierCode', 'zt', 'shbz', 'tsbz',
  'jsbz', 'gzy', 'mzy', 'yljsy', 'zbbz', 'zlff', 'sjap', 'yldw', 'ypgg',
  'ybdm', 'pzwh', 'yptssx', 'ypflCode', 'jzlx', 'zjtzsj', 'xglx', 'ghdw',
  'sfdlMc', 'jxmc', 'ypflMc', 'LastYBUploadTime', 'isSynch', 'mrpc', 'isKss',
  'kssId', 'jybz', 'ybbz', 'xnhybdm', 'bz', 'gjybdm', 'gjybmc', 'tsypbz',
  'mryf', 'mryfmc', 'ybgg', 'ypzsm',
];
function sysMedicineRow(): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const f of SYS_MEDICINE_STR) row[f] = null;
  for (const f of ['ypId', 'ypsxId', 'mrbzq', 'ypcd']) row[f] = 0;
  for (const f of ['cfl', 'jl', 'bzs', 'mzcls', 'zycls', 'cls', 'lsj', 'pfj', 'zfbl'])
    row[f] = 0;
  for (const f of [
    'medid', 'medextid', 'px', 'syts', 'kcyjz', 'yl', 'dczdjl', 'dczdsl',
    'ljzdjl', 'ljzdsl', 'mrjl', 'cxjje', 'dcxl', 'mbxl',
  ])
    row[f] = null;
  row.ypId = 7;
  row.ypmc = 'Paracetamol';
  row.gjybdm = '0';
  return row;
}

const CHARGE_ITEM_STR = [
  'sfxmCode', 'sfxmmc', 'sfdlCode', 'badlCode', 'nbdlCode', 'OrganizeId', 'py',
  'dw', 'flCode', 'zfxz', 'mzzybz', 'ssbz', 'tsbz', 'sfbz', 'ybdm', 'wjdm',
  'CreatorCode', 'LastModifyTime', 'LastModifierCode', 'zt', 'bz', 'zxks',
  'gg', 'LastYBUploadTime', 'ssdj', 'sqlx', 'ybbz', 'xnhybdm', 'gjybdm',
  'pzwh', 'sccj', 'gjybmc', 'iswzsame',
];
function chargeItemRow(): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const f of CHARGE_ITEM_STR) row[f] = null;
  row.sfxmId = 3;
  row.dj = 0;
  row.zfbl = 0;
  row.CreateTime = '2026-01-01 00:00:00';
  for (const f of ['px', 'duration', 'dwjls', 'jjcl', 'cxjje']) row[f] = null;
  row.sfxmmc = 'Siêu âm';
  return row;
}

function strRow(fields: string[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f, null]));
}

const YB_YP = [
  'ypdm', 'sjly', 'zcmc', 'spmc', 'zcjx', 'sjjx', 'zcgg', 'sjgg', 'bzcz',
  'zxbzsl', 'zxzjdw', 'zxbzdw', 'ypqy', 'shypcyr', 'pzwh', 'ypzwh', 'ypbwm',
  'fbzqymc', 'scqy', 'sczt', 'ybypmc', 'ybjyl', 'ybjx', 'bh', 'bz', 'jyl',
  'bz1', 'bztssxbs', 'ybzfbz', 'pym', 'ypid',
];
const YB_CL_STR = [
  'hcdm', 'yjfl', 'ejfl', 'sjfl', 'ybtym', 'cz', 'tz', 'zcbah', 'djcpmc',
  'hcqy', 'zcbar', 'pym', 'ybxz',
];
const YB_XM = [
  'jscsbm', 'gjxmdm', 'gjxmmc', 'bm', 'xmmc', 'xmnh', 'cwnr', 'jjdw', 'sm',
  'ybxz', 'pym',
];
const MLDZ = ['code', 'name', 'gg', 'gjybdm', 'isdz'];

const paged = (row: Record<string, unknown>) => ({
  rows: [row],
  total: 1,
  page: 1,
  records: 1,
});

describe('dot2455 Combination 7 action đọc typed fail-closed', () => {
  it('lưới hệ thống thuốc/vật tư: SysMedicineVO thật qua, {} / sai kiểu chặn', () => {
    for (const action of ['Combination_GetYpxxList', 'Combination_GetClxxList']) {
      const schema = basePagedSchemaForAction(action);
      expect(schema.safeParse(paged(sysMedicineRow())).success).toBe(true);
      expect(schema.safeParse(paged({})).success).toBe(false);
      expect(
        schema.safeParse(paged({ ...sysMedicineRow(), ypId: '7' })).success,
      ).toBe(false);
      expect(
        schema.safeParse(paged({ ...sysMedicineRow(), lsj: '1000' })).success,
      ).toBe(false);
      expect(
        schema.safeParse(paged({ ...sysMedicineRow(), gjybdm: 0 })).success,
      ).toBe(false);
      const missing = sysMedicineRow();
      delete missing.ypzsm;
      expect(schema.safeParse(paged(missing)).success).toBe(false);
    }
  });

  it('lưới hệ thống hạng mục: SysChargeItemEntity thật qua, sai kiểu chặn', () => {
    const schema = basePagedSchemaForAction('Combination_GetXmxxList');
    expect(schema.safeParse(paged(chargeItemRow())).success).toBe(true);
    expect(schema.safeParse(paged({})).success).toBe(false);
    expect(
      schema.safeParse(paged({ ...chargeItemRow(), sfxmId: '3' })).success,
    ).toBe(false);
    expect(
      schema.safeParse(paged({ ...chargeItemRow(), CreateTime: null })).success,
    ).toBe(false);
    expect(
      schema.safeParse(paged({ ...chargeItemRow(), dj: null })).success,
    ).toBe(false);
  });

  it('đối chiếu danh mục: MldzxxVO 5 string, isdz nhãn thật giữ, sai kiểu chặn', () => {
    const schema = basePagedSchemaForAction('Combination_GetMldzxxList');
    const row: Record<string, unknown> = { ...strRow(MLDZ), name: 'Paracetamol', isdz: 'Chưa đối chiếu' };
    expect(schema.safeParse(paged(row)).success).toBe(true);
    expect(schema.safeParse(paged({})).success).toBe(false);
    expect(schema.safeParse(paged({ ...row, isdz: 0 })).success).toBe(false);
    const missing = { ...row };
    delete missing.code;
    expect(schema.safeParse(paged(missing)).success).toBe(false);
  });

  it('lưới BHYT mảng trần: VO thật qua, {} / sai kiểu / thiếu field chặn', () => {
    const yp = basePagedSchemaForAction('Combination_GetYpypxxList');
    const ypRow: Record<string, unknown> = { ...strRow(YB_YP), ypdm: '123', zcmc: 'Paracetamol' };
    expect(yp.safeParse([ypRow]).success).toBe(true);
    expect(yp.safeParse([{}]).success).toBe(false);
    expect(yp.safeParse([{ ...ypRow, ypdm: 123 }]).success).toBe(false);
    const ypMissing = { ...ypRow };
    delete ypMissing.ypid;
    expect(yp.safeParse([ypMissing]).success).toBe(false);

    const cl = basePagedSchemaForAction('Combination_GetYbclxxList');
    const clRow = { ...strRow(YB_CL_STR), ggxhs: 0, hcdm: 'HC01' };
    expect(cl.safeParse([clRow]).success).toBe(true);
    expect(cl.safeParse([{}]).success).toBe(false);
    // ggxhs double non-nullable: chuỗi/null đều là lệch spec.
    expect(cl.safeParse([{ ...clRow, ggxhs: '1' }]).success).toBe(false);
    expect(cl.safeParse([{ ...clRow, ggxhs: null }]).success).toBe(false);

    const xm = basePagedSchemaForAction('Combination_GetYbxmxxList');
    const xmRow = { ...strRow(YB_XM), gjxmdm: 'DV01' };
    expect(xm.safeParse([xmRow]).success).toBe(true);
    expect(xm.safeParse([{}]).success).toBe(false);
    expect(xm.safeParse([{ ...xmRow, gjxmdm: 1 }]).success).toBe(false);
  });

  it('rỗng thật giữ nguyên: [] và paged 0/0 qua cả 7 action', () => {
    for (const action of [
      'Combination_GetYpxxList',
      'Combination_GetClxxList',
      'Combination_GetXmxxList',
      'Combination_GetMldzxxList',
      'Combination_GetYpypxxList',
      'Combination_GetYbclxxList',
      'Combination_GetYbxmxxList',
    ]) {
      const schema = basePagedSchemaForAction(action);
      expect(schema.safeParse([]).success).toBe(true);
      expect(
        schema.safeParse({ rows: [], total: 0, page: 1, records: 0 }).success,
      ).toBe(true);
    }
  });

  it('submit đối mã BHYT vẫn chặn: Save* không allowlist đọc/ghi', () => {
    for (const a of [
      'Combination_SaveYpYb',
      'Combination_SaveYpcl',
      'Combination_SaveYpxm',
    ]) {
      expect(BASE_READ_ACTIONS[a]).toBeUndefined();
      expect(BASE_WRITE_ACTIONS[a]).toBeUndefined();
    }
    for (const a of [
      'Combination_GetYpxxList',
      'Combination_GetClxxList',
      'Combination_GetXmxxList',
      'Combination_GetMldzxxList',
      'Combination_GetYpypxxList',
      'Combination_GetYbclxxList',
      'Combination_GetYbxmxxList',
    ])
      expect(BASE_READ_ACTIONS[a]).toBe('paged');
  });
});
