// dot-2393 (verify387, review vong 4 web-base-hosp, A071-A074
// GzybBaseInfo): doi chieu Web MVC goc
// Areas/Settlement/Views/GzybBaseInfo/{Index,MedicalInsuranceCatalogue}
// + GzybBaseInfoController + GzybBaseInfoDmnService vs Next
// /thanh-toan/co-so-bao-hiem-y-te.
// Truoc: trang dung BaseCrudClient listAction CatalogueData KHONG
// tbname (DmnService switch default sqlstr='' -> return null) va cot
// Code/Name khong co trong G_yb_mluCommon_Info -> luoi khong bao gio
// co du lieu that; GetVer/GetGzybItemCode_MaxLsh BFF-only, khong UI
// caller. Nay: component rieng noi doc that 3 action (chon danh muc
// 1301..1315 -> GetVer bbh + CatalogueData tbname/key, nut lay
// MaxLsh), tai BHYT cuc bo 127.0.0.1:33333/ActiveX + ghi doi chieu
// ma giu chan trung thuc, khong nut gia.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GZYB_CATALOGUES,
  catalogueColumns,
  isGzybCatalogueCode,
  parseCataloguePage,
  parseGzybMaxLsh,
  parseGzybVer,
} from '@/app/thanh-toan/co-so-bao-hiem-y-te/gzyb-catalogue';

const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const pageDir = 'src/app/thanh-toan/co-so-bao-hiem-y-te';

describe('dot2393 danh muc BHYT goc (MedicalInsuranceCatalogue XZNR)', () => {
  it('dung 13 ma danh muc tai xuong cua view goc, khong 1304/1312...', () => {
    expect(GZYB_CATALOGUES.map((c) => c.code)).toEqual([
      '1301', '1302', '1303', '1305', '1306', '1307', '1308',
      '1309', '1310', '1311', '1313', '1314', '1315',
    ]);
    expect(isGzybCatalogueCode('1305')).toBe(true);
    for (const bad of ['0', '1304', '1312', '', 'G_yb_trt_serv_b']) {
      expect(isGzybCatalogueCode(bad)).toBe(false);
    }
  });

  it('cot theo SELECT DmnService tung danh muc, co VER/VALI_FLAG', () => {
    const c1301 = catalogueColumns('1301').map((c) => c.name);
    expect(c1301).toContain('MED_LIST_CODG');
    expect(c1301).toContain('REG_NAME');
    expect(c1301).not.toContain('Code');
    expect(c1301).not.toContain('Name');
    for (const c of GZYB_CATALOGUES) {
      const names = catalogueColumns(c.code).map((x) => x.name);
      expect(names, c.code).toContain('VER');
      expect(names, c.code).toContain('VALI_FLAG');
      expect(new Set(names).size, c.code).toBe(names.length);
    }
    expect(catalogueColumns('1307').map((c) => c.name)).toContain('DIAG_CODE');
    expect(() => catalogueColumns('0')).toThrow();
  });
});

describe('dot2393 parse fail-closed (GetVer/MaxLsh/CatalogueData)', () => {
  it('GetVer: bbh chuoi/so nguyen, rac thi nem', () => {
    expect(parseGzybVer({ bbh: '20240101' })).toBe('20240101');
    expect(parseGzybVer({ bbh: '0' })).toBe('0');
    expect(parseGzybVer({ bbh: 0 })).toBe('0');
    for (const bad of [null, {}, { bbh: '' }, { bbh: '  ' }, { bbh: {} }, { bbh: [] }, { bbh: 1.5 }, '0']) {
      expect(() => parseGzybVer(bad)).toThrow();
    }
  });

  it('MaxLsh: int >=0 ke ca 0; null = API bat loi goc (rong) -> null, rac nem', () => {
    expect(parseGzybMaxLsh({ maxlsh: 0 })).toBe(0);
    expect(parseGzybMaxLsh({ maxlsh: 12345 })).toBe(12345);
    expect(parseGzybMaxLsh({ maxlsh: null })).toBeNull();
    for (const bad of [null, {}, { maxlsh: '12' }, { maxlsh: -1 }, { maxlsh: 1.5 }, { maxlsh: true }]) {
      expect(() => parseGzybMaxLsh(bad)).toThrow();
    }
  });

  it('CatalogueData paged: rows object + records nguyen >= rows, rac nem', () => {
    expect(parseCataloguePage({ rows: [{ MED_LIST_CODG: 'A' }], records: 1, total: 1, page: 1 }))
      .toEqual({ rows: [{ MED_LIST_CODG: 'A' }], records: 1 });
    expect(parseCataloguePage({ rows: [], total: 0, page: 1, records: 0 })).toEqual({ rows: [], records: 0 });
    for (const bad of [
      null, [], { rows: null, records: 0 }, { rows: [null], records: 1 },
      { rows: [], records: -1 }, { rows: [{ a: 1 }], records: 0 },
      { rows: [], records: 'x' }, { rows: [] },
    ]) {
      expect(() => parseCataloguePage(bad)).toThrow();
    }
  });
});

describe('dot2393 UI caller that, khong mo ghi/tai cuc bo', () => {
  const page = read(`${pageDir}/page.tsx`);
  const client = read(`${pageDir}/GzybCatalogueClient.tsx`);

  it('trang bo BaseCrudClient Code/Name, dung component rieng', () => {
    expect(page).toContain('GzybCatalogueClient');
    expect(page).not.toContain('BaseCrudClient');
    expect(page).not.toContain("name: 'Code'");
  });

  it('client goi doc that GetVer + CatalogueData(tbname) + MaxLsh qua /api/base', () => {
    expect(client).toContain('GzybBaseInfo_GetVer');
    expect(client).toContain('GzybBaseInfo_CatalogueData');
    expect(client).toContain('GzybBaseInfo_GetGzybItemCode_MaxLsh');
    expect(client).toContain('tbname');
    expect(client).toContain('/api/base?');
  });

  it('khong goi ghi doi chieu ma, khong fetch dich vu BHYT cuc bo', () => {
    expect(client).not.toContain('SaveCodeConstrast');
    expect(client).not.toContain('33333');
    expect(client).not.toContain('ActiveXObject');
    expect(page).not.toContain('SaveCodeConstrast');
  });
});
