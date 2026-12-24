// dot-2456 review vong 53 (GzybBaseInfo A073 Index/A074
// MedicalInsuranceCatalogue + submit tim kiem lien quan, KHONG
// BHYT external/SyncYbyp/upload/SaveCodeConstrast): doi chieu
// Views/GzybBaseInfo goc + GzybBaseInfoController +
// HOSP.API BaseController.Settlement + GzybBaseInfoDmnService/VO.
// Truoc: BFF khong validate doc Gzyb — tbname thieu/la/1304/bang
// tho lot upstream, GetVer tra bbh "0" gia, CatalogueData tra
// rows[]/records 0 gia (sqlstr='' -> catch -> null -> Paged []),
// key/page/rows rac bi ep thang lang le; GetVer/MaxLsh khai
// 'any', luoi CatalogueData dong record long (VALI_FLAG/MIN_PAC_CNT
// sai kieu lot), nhan cot 1301 con ma truong tho du VO co comment.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GZYB_CATALOGUES,
  catalogueColumns,
} from '@/app/thanh-toan/co-so-bao-hiem-y-te/gzyb-catalogue';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import {
  GzybCatalogueRowSchema,
  GzybMaxLshSchema,
  GzybVerSchema,
  basePagedSchemaForAction,
  baseRowSchemaForAction,
} from '@/lib/base-api';
import {
  GZYB_CATALOGUE_CODES,
  validateGzybBaseInfoRead,
} from '@/lib/gzyb-base-info';

const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('dot2456 BFF validator doc Gzyb fail-closed', () => {
  it('13 ma khop select XZNR goc/UI, khong 1304/1312/bang tho', () => {
    expect([...GZYB_CATALOGUE_CODES]).toEqual(
      GZYB_CATALOGUES.map((c) => c.code),
    );
  });

  it('GetVer: tbname bat buoc dung 13 ma, chuan hoa trim/case, bo field la', () => {
    const ok: Record<string, unknown> = { tbname: ' 1305 ', junk: 'x' };
    expect(validateGzybBaseInfoRead('GzybBaseInfo_GetVer', ok)).toBeNull();
    expect(ok).toEqual({ tbname: '1305' });
    const okCase: Record<string, unknown> = { TBNAME: '1301' };
    expect(validateGzybBaseInfoRead('GzybBaseInfo_GetVer', okCase)).toBeNull();
    expect(okCase).toEqual({ tbname: '1301' });
    for (const bad of [
      {},
      { tbname: '' },
      { tbname: '0' },
      { tbname: '1304' },
      { tbname: '1312' },
      { tbname: 'G_yb_trt_serv_b' },
      { tbname: 1305 },
      { tbname: ['1305'] },
      { tbname: '1305', TBNAME: '1301' },
    ]) {
      expect(
        validateGzybBaseInfoRead('GzybBaseInfo_GetVer', { ...bad }),
        JSON.stringify(bad),
      ).toBe('Vui lòng chọn danh mục');
    }
  });

  it('CatalogueData: tbname + key/keyword + page/rows fail-closed', () => {
    const ok: Record<string, unknown> = {
      tbname: '1307',
      keyword: '  tim  ',
      page: '2',
      rows: '15',
      sidx: 'DROP',
    };
    expect(
      validateGzybBaseInfoRead('GzybBaseInfo_CatalogueData', ok),
    ).toBeNull();
    expect(ok).toEqual({ tbname: '1307', key: 'tim', page: 2, rows: 15 });
    const empty: Record<string, unknown> = { tbname: '1307', key: '' };
    expect(
      validateGzybBaseInfoRead('GzybBaseInfo_CatalogueData', empty),
    ).toBeNull();
    expect(empty).toEqual({ tbname: '1307', key: '' });
    for (const bad of [
      { tbname: '1307', key: 5 },
      { tbname: '1307', key: 'a', keyword: 'b' },
      { tbname: '1307', key: 'x'.repeat(201) },
      { tbname: '1307', page: '0' },
      { tbname: '1307', page: '-1' },
      { tbname: '1307', page: '1.5' },
      { tbname: '1307', page: 'abc' },
      { tbname: '1307', rows: '0' },
      { tbname: '1307', rows: '501' },
      { tbname: '1307', rows: 15.5 },
    ]) {
      expect(
        validateGzybBaseInfoRead('GzybBaseInfo_CatalogueData', { ...bad }),
        JSON.stringify(bad),
      ).not.toBeNull();
    }
  });

  it('MaxLsh khong tham so goc: bo moi field client khai', () => {
    const p: Record<string, unknown> = { tbname: '1305', key: 'x' };
    expect(
      validateGzybBaseInfoRead('GzybBaseInfo_GetGzybItemCode_MaxLsh', p),
    ).toBeNull();
    expect(p).toEqual({});
  });

  it('BFF dispatch gan validator cho 3 action doc Gzyb', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('validateGzybBaseInfoRead');
    expect(bff).toContain('GzybBaseInfo_CatalogueData');
  });
});

describe('dot2456 typed schema GetVer/MaxLsh/luoi CatalogueData', () => {
  it('GetVer/MaxLsh tu any sang row typed', () => {
    expect(BASE_READ_ACTIONS.GzybBaseInfo_GetVer).toBe('row');
    expect(BASE_READ_ACTIONS.GzybBaseInfo_GetGzybItemCode_MaxLsh).toBe('row');
    expect(BASE_READ_ACTIONS.GzybBaseInfo_CatalogueData).toBe('paged');
    expect(baseRowSchemaForAction('GzybBaseInfo_GetVer')).toBe(GzybVerSchema);
    expect(
      baseRowSchemaForAction('GzybBaseInfo_GetGzybItemCode_MaxLsh'),
    ).toBe(GzybMaxLshSchema);
    expect(GzybVerSchema.parse({ bbh: '0' })).toEqual({ bbh: '0' });
    expect(GzybVerSchema.parse({ bbh: '20240101' })).toEqual({
      bbh: '20240101',
    });
    for (const bad of [{}, { bbh: '' }, { bbh: '  ' }, { bbh: 0 }, { bbh: null }]) {
      expect(() => GzybVerSchema.parse(bad)).toThrow();
    }
    expect(GzybMaxLshSchema.parse({ maxlsh: 0 })).toEqual({ maxlsh: 0 });
    expect(GzybMaxLshSchema.parse({ maxlsh: null })).toEqual({
      maxlsh: null,
    });
    for (const bad of [{}, { maxlsh: -1 }, { maxlsh: 1.5 }, { maxlsh: '12' }]) {
      expect(() => GzybMaxLshSchema.parse(bad)).toThrow();
    }
  });

  it('dong luoi VO G_yb_mluCommon_Info: string/null, MIN_PAC_CNT int, VALI_FLAG Co/Khong/rong', () => {
    const fields = new Set<string>();
    for (const c of GZYB_CATALOGUES) {
      for (const col of catalogueColumns(c.code)) fields.add(col.name);
    }
    const row: Record<string, unknown> = {};
    for (const f of fields) row[f] = null;
    row.MED_LIST_CODG = 'A01';
    row.VER = '2024';
    row.VALI_FLAG = 'Có';
    row.MIN_PAC_CNT = 10;
    expect(GzybCatalogueRowSchema.parse(row)).toMatchObject({
      MED_LIST_CODG: 'A01',
      VALI_FLAG: 'Có',
      MIN_PAC_CNT: 10,
    });
    const paged = basePagedSchemaForAction('GzybBaseInfo_CatalogueData');
    expect(
      paged.parse({ rows: [row], total: 1, page: 1, records: 1 }),
    ).toMatchObject({ records: 1 });
    for (const bad of [
      { ...row, VALI_FLAG: '1' },
      { ...row, VALI_FLAG: true },
      { ...row, MIN_PAC_CNT: '10' },
      { ...row, MIN_PAC_CNT: 1.5 },
      { ...row, MED_LIST_CODG: 123 },
      { MED_LIST_CODG: 'A01' },
    ]) {
      expect(() => GzybCatalogueRowSchema.parse(bad)).toThrow();
    }
  });
});

describe('dot2456 nhan cot dung VO goc + khong mo ghi BHYT', () => {
  it('cot 1301 co nhan tieng Viet tu comment VO, khong ma truong tho', () => {
    const labels = Object.fromEntries(
      catalogueColumns('1301').map((c) => [c.name, c.label]),
    );
    expect(labels.DRUGSTDCODE).toBe('Mã chuẩn của thuốc');
    expect(labels.DRUG_DOSFORM_NAME).toBe('Tên dạng bào chế thuốc');
    expect(labels.DRUG_SPEC).toBe('Quy cách thuốc');
    expect(labels.EACH_DOS).toBe('Liều dùng mỗi lần');
    expect(labels.OTC_FLAG).toBe('Cờ thuốc không kê đơn');
    expect(labels.EFCC_ATD).toBe('Chức năng và chỉ định');
    expect(labels.MIN_PAC_CNT).toBe('Số lượng đóng gói nhỏ nhất');
    expect(labels.PRODENTP_NAME).toBe('Tên doanh nghiệp sản xuất');
    expect(labels.MKT_STAS).toBe('Trạng thái thị trường');
  });

  it('SaveCodeConstrast/SyncYbyp/upload van khong trong allowlist ghi', () => {
    for (const a of Object.keys(BASE_WRITE_ACTIONS)) {
      expect(a).not.toContain('SaveCodeConstrast');
      expect(a).not.toContain('SyncYbyp');
      expect(a).not.toContain('Gzyb');
    }
  });
});
