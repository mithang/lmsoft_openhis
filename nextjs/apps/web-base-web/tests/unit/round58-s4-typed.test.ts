import { describe, expect, it } from 'vitest';
import {
  BASE_TYPED_PAGED_ACTIONS,
  BasePagedSchema,
  SysChargeItemGridPagedSchema,
  SysMedicineGridPagedSchema,
  basePagedSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 58 S4 — typed fail-closed hai lưới 'paged' cuối cùng
 * còn qua BasePagedSchema record lỏng (danh mục thuốc, hạng
 * mục phí), đóng 25/25 action 'paged' của allowlist, form
 * 'row' của chúng đã typed.
 *
 * Spec gốc HOSP.API + service: cả hai luôn trả đối tượng
 * phân trang Paged(...) (phí thêm EmptyPaged rỗng 0/0 khi cơ
 * sở không phải cơ sở y tế), mảng trần là lệch spec. Thuốc:
 * SQL xt_yp JOIN xt_ypsx cùng OrganizeId = ScopeOrg ('*' dùng
 * chung thật) LEFT JOIN lấy sfdlMc/jxmc/ypflMc (join miss
 * null giữ), dòng SysMedicineVO đủ 94 property (cột không
 * select giữ default null/0, OrganizeId không select nên
 * null thật), zt chỉ lọc khi tham số không rỗng, isSynch
 * case SQL theo ybdm (null -> '2', còn lại '1'/'0'), repo
 * ghi không chặn trùng ypCode. Phí: SQL a.* xt_sfxm(_base)
 * WHERE OrganizeId = ScopeOrg (mọi dòng cùng một cơ sở không
 * trắng, '*' thật) LEFT JOIN xt_sfdl lấy sfdlmc (null giữ),
 * dòng SysChargeItemVO = entity + sfdlmc/isSynch, sfxmId
 * IDENTITY dương, isSynch case SQL trên a.* (ybdm null ->
 * '2'; thiếu thời gian đồng bộ/sửa cuối -> '0'), repo ghi
 * chặn trùng sfxmCode trong cơ sở. Trước sửa dòng {}/sai
 * kiểu/thiếu trường, trùng khóa, lẫn cơ sở, lệch isSynch,
 * mảng trần và mảng thưa có lỗ đều qua thành lưới giả.
 */

const medicineRow = {
  ypId: 1,
  ypCode: 'YP01',
  ypmc: 'Thuốc mẫu',
  TopOrganizeId: null,
  OrganizeId: null,
  ypqz: null,
  yphz: null,
  spm: null,
  py: 'TM',
  cfl: 0,
  cfdw: null,
  jl: 0,
  jldw: null,
  bzs: 0,
  bzdw: null,
  mzcls: 0,
  mzcldw: null,
  zxdw: null,
  zycls: 0,
  zycldw: null,
  cls: 0,
  cldw: null,
  djdw: null,
  lsj: 0,
  pfj: 0,
  zfbl: 0,
  zfxz: null,
  dlCode: null,
  jx: null,
  ycmc: null,
  medid: null,
  medextid: null,
  ypbzdm: null,
  yfbmCode: null,
  nbdl: null,
  mzzybz: null,
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
  ypsxId: 0,
  shbz: null,
  tsbz: null,
  jsbz: null,
  gzy: null,
  mzy: null,
  yljsy: null,
  zbbz: null,
  zlff: null,
  sjap: null,
  yl: null,
  yldw: null,
  ypgg: null,
  ybdm: null,
  syts: null,
  dczdjl: null,
  dczdsl: null,
  ljzdjl: null,
  ljzdsl: null,
  pzwh: null,
  yptssx: null,
  ypflCode: null,
  jzlx: null,
  mrbzq: 0,
  zjtzsj: null,
  xglx: null,
  ghdw: null,
  ypcd: 0,
  sfdlMc: null,
  jxmc: null,
  ypflMc: null,
  LastYBUploadTime: null,
  isSynch: '2',
  mrjl: null,
  mrpc: null,
  isKss: null,
  kssId: null,
  jybz: null,
  ybbz: null,
  xnhybdm: null,
  bz: null,
  gjybdm: null,
  gjybmc: null,
  cxjje: null,
  tsypbz: null,
  dcxl: null,
  mbxl: null,
  mryf: null,
  mryfmc: null,
  ybgg: null,
  ypzsm: null,
  kcyjz: null,
};

const chargeRow = {
  sfxmId: 1,
  sfxmCode: 'HP01',
  sfxmmc: 'Hạng mục phí mẫu',
  sfdlCode: null,
  badlCode: null,
  nbdlCode: null,
  OrganizeId: 'org-1',
  py: 'HMPM',
  dw: null,
  dj: 0,
  flCode: null,
  zfbl: 0,
  zfxz: null,
  mzzybz: null,
  ssbz: null,
  tsbz: null,
  sfbz: null,
  ybdm: null,
  wjdm: null,
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
  duration: null,
  bz: null,
  dwjls: null,
  jjcl: null,
  zxks: null,
  gg: null,
  LastYBUploadTime: null,
  ssdj: null,
  sqlx: null,
  ybbz: null,
  xnhybdm: null,
  gjybdm: null,
  cxjje: null,
  pzwh: null,
  sccj: null,
  gjybmc: null,
  iswzsame: null,
  sfdlmc: null,
  isSynch: '2',
};

const paged = (rows: unknown[]) => ({
  rows,
  total: rows.length === 0 ? 0 : 1,
  page: 1,
  records: rows.length,
});

describe('vòng 58 S4 lưới thuốc/hạng mục phí typed fail-closed', () => {
  it('định tuyến theo action, khóa 25/25 paged, ngoài bảng giữ schema chung', () => {
    expect(basePagedSchemaForAction('SysMedicine_GetGridJson')).toBe(
      SysMedicineGridPagedSchema,
    );
    expect(basePagedSchemaForAction('SysChargeItem_GetGridJson')).toBe(
      SysChargeItemGridPagedSchema,
    );
    expect(BASE_TYPED_PAGED_ACTIONS).toHaveLength(25);
    expect(basePagedSchemaForAction('constructor')).toBe(BasePagedSchema);
    expect(basePagedSchemaForAction('ActionLa_GetGridJson')).toBe(
      BasePagedSchema,
    );
  });

  it('dữ liệu thật/[]/0/null/passthrough giữ, mảng trần bị chặn', () => {
    for (const schema of [
      SysMedicineGridPagedSchema,
      SysChargeItemGridPagedSchema,
    ]) {
      // Rỗng thật (EmptyPaged của phí, trang không dòng của
      // thuốc) và trang vượt cuối giữ nguyên, không rỗng giả.
      expect(schema.parse(paged([]))).toEqual({
        rows: [],
        total: 0,
        page: 1,
        records: 0,
      });
      expect(
        schema.parse({ rows: [], total: 2, page: 3, records: 20 }),
      ).toEqual({ rows: [], total: 2, page: 3, records: 20 });
    }
    // zt '0', px/giá 0, join miss null, trường lạ passthrough
    // là giá trị thật; OrganizeId thuốc null (không select).
    const medicines = SysMedicineGridPagedSchema.parse(
      paged([
        { ...medicineRow, zt: '0', truongLa: 'giữ nguyên' },
        {
          ...medicineRow,
          ypId: 2,
          ybdm: 'YB01',
          isSynch: '1',
          sfdlMc: 'Nhóm phí mẫu',
        },
      ]),
    ) as { rows: Array<Record<string, unknown>>; records: number };
    expect(medicines.records).toBe(2);
    expect(medicines.rows[0]?.zt).toBe('0');
    expect(medicines.rows[0]?.px).toBe(0);
    expect(medicines.rows[0]?.lsj).toBe(0);
    expect(medicines.rows[0]?.OrganizeId).toBeNull();
    expect(medicines.rows[0]?.sfdlMc).toBeNull();
    expect(medicines.rows[0]?.truongLa).toBe('giữ nguyên');
    // Repo ghi không chặn trùng ypCode: cùng mã khác ypId
    // vẫn qua, không khóa cứng dữ liệu cũ.
    expect(
      SysMedicineGridPagedSchema.safeParse(
        paged([medicineRow, { ...medicineRow, ypId: 2 }]),
      ).success,
    ).toBe(true);
    // Mảng trần là lệch spec ở cả hai lưới (gốc luôn Paged).
    expect(SysMedicineGridPagedSchema.safeParse([medicineRow]).success).toBe(
      false,
    );
    expect(SysChargeItemGridPagedSchema.safeParse([chargeRow]).success).toBe(
      false,
    );

    const charges = SysChargeItemGridPagedSchema.parse(
      paged([
        { ...chargeRow, zt: '0', truongLa: 'giữ nguyên' },
        {
          ...chargeRow,
          sfxmId: 2,
          sfxmCode: 'HP02',
          OrganizeId: ' ORG-1 ',
          ybdm: 'YB01',
          LastYBUploadTime: '2026-01-02T00:00:00',
          LastModifyTime: '2026-01-01T00:00:00',
          isSynch: '1',
          sfdlmc: 'Nhóm phí mẫu',
        },
      ]),
    ) as { rows: Array<Record<string, unknown>> };
    expect(charges.rows[0]?.zt).toBe('0');
    expect(charges.rows[0]?.dj).toBe(0);
    expect(charges.rows[0]?.sfdlmc).toBeNull();
    expect(charges.rows[0]?.truongLa).toBe('giữ nguyên');
    // Phạm vi dùng chung '*' là cơ sở thật của lưới phí.
    expect(
      SysChargeItemGridPagedSchema.safeParse(
        paged([{ ...chargeRow, OrganizeId: '*' }]),
      ).success,
    ).toBe(true);
  });

  it('dòng rác/sai kiểu/thiếu trường/lệch isSynch fail-closed', () => {
    const { CreateTime: _droppedMed, ...medicineMissing } = medicineRow;
    for (const rows of [
      [{}],
      [null],
      [medicineMissing],
      [{ ...medicineRow, ypId: '1' }],
      [{ ...medicineRow, lsj: '0' }],
      [{ ...medicineRow, lsj: Number.POSITIVE_INFINITY }],
      [{ ...medicineRow, px: 1.5 }],
      [{ ...medicineRow, isSynch: null }],
      [{ ...medicineRow, isSynch: '3' }],
      [{ ...medicineRow, isSynch: 2 }],
      // ybdm null thì case SQL luôn '2', và ngược lại.
      [{ ...medicineRow, isSynch: '1' }],
      [{ ...medicineRow, ybdm: 'YB01' }],
    ]) {
      expect(SysMedicineGridPagedSchema.safeParse(paged(rows)).success).toBe(
        false,
      );
    }
    const { CreateTime: _droppedCharge, ...chargeMissing } = chargeRow;
    for (const rows of [
      [{}],
      [null],
      [chargeMissing],
      [{ ...chargeRow, sfxmId: 0 }],
      [{ ...chargeRow, sfxmId: -1 }],
      [{ ...chargeRow, sfxmId: '1' }],
      [{ ...chargeRow, dj: '0' }],
      [{ ...chargeRow, dj: Number.NaN }],
      [{ ...chargeRow, OrganizeId: null }],
      [{ ...chargeRow, OrganizeId: '  ' }],
      [{ ...chargeRow, CreateTime: '  ' }],
      [{ ...chargeRow, sfdlmc: 1 }],
      [{ ...chargeRow, isSynch: null }],
      [{ ...chargeRow, isSynch: '1' }],
      [{ ...chargeRow, ybdm: 'YB01' }],
      // Có ybdm mà thiếu thời gian đồng bộ hoặc sửa cuối thì
      // case SQL luôn '0', không thể '1'.
      [
        {
          ...chargeRow,
          ybdm: 'YB01',
          LastModifyTime: '2026-01-01T00:00:00',
          isSynch: '1',
        },
      ],
      [
        {
          ...chargeRow,
          ybdm: 'YB01',
          LastYBUploadTime: '2026-01-02T00:00:00',
          isSynch: '1',
        },
      ],
    ]) {
      expect(SysChargeItemGridPagedSchema.safeParse(paged(rows)).success).toBe(
        false,
      );
    }
    // Lỗi isSynch có thông điệp tiếng Việt rõ họ dữ liệu.
    const medError = SysMedicineGridPagedSchema.safeParse(
      paged([{ ...medicineRow, isSynch: '1' }]),
    );
    expect(medError.success).toBe(false);
    if (!medError.success) {
      expect(medError.error.issues[0]?.message).toContain('danh mục thuốc');
    }
    const chargeError = SysChargeItemGridPagedSchema.safeParse(
      paged([{ ...chargeRow, isSynch: '1' }]),
    );
    expect(chargeError.success).toBe(false);
    if (!chargeError.success) {
      expect(chargeError.error.issues[0]?.message).toContain('hạng mục phí');
    }
  });

  it('trùng khóa chính/mã, lẫn cơ sở, mảng thưa có lỗ fail-closed', () => {
    expect(
      SysMedicineGridPagedSchema.safeParse(
        paged([medicineRow, { ...medicineRow, ypCode: 'YP99' }]),
      ).success,
    ).toBe(false);
    const sparseMed: unknown[] = [medicineRow];
    sparseMed.length = 2;
    expect(
      SysMedicineGridPagedSchema.safeParse({
        rows: sparseMed,
        total: 1,
        page: 1,
        records: 2,
      }).success,
    ).toBe(false);

    expect(
      SysChargeItemGridPagedSchema.safeParse(
        paged([chargeRow, { ...chargeRow, sfxmCode: 'HP99' }]),
      ).success,
    ).toBe(false);
    expect(
      SysChargeItemGridPagedSchema.safeParse(
        paged([
          chargeRow,
          { ...chargeRow, sfxmId: 2, sfxmCode: ' hp01 ' },
        ]),
      ).success,
    ).toBe(false);
    // Lẫn cơ sở khác trong một lưới phí là lệch spec.
    expect(
      SysChargeItemGridPagedSchema.safeParse(
        paged([
          chargeRow,
          { ...chargeRow, sfxmId: 2, sfxmCode: 'HP02', OrganizeId: 'org-2' },
        ]),
      ).success,
    ).toBe(false);
    const sparseCharge: unknown[] = [chargeRow];
    sparseCharge.length = 2;
    expect(
      SysChargeItemGridPagedSchema.safeParse({
        rows: sparseCharge,
        total: 1,
        page: 1,
        records: 2,
      }).success,
    ).toBe(false);
  });
});
