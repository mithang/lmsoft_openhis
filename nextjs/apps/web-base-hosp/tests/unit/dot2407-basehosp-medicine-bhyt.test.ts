import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  coefficientFromData,
  fetchTradePricePlus,
  fetchXnhMedicines,
  fetchYbMedicines,
  fetchYbNames,
  lxLabelForSfdl,
  retailPricePreview,
  xnhFromRows,
  ybMedicineFill,
  ybMedicinesFromRows,
  ybNameFill,
  ybNamesFromRows,
  type MedicineBhytFetch,
} from '@/app/du-lieu-co-ban/thuoc/medicine-bhyt';

/**
 * dot-2407 (review vòng 12, cụm SysMedicine BHYT A265/A266/A269/A273):
 * Gốc Web MVC SysMedicineController (Controllers/PharmacyDrugStorage)
 * + Views/SysMedicine/SysMedicineAdd.cshtml (floating selector
 * #ypmc/#gjybdm -> GetFloatingYPXXJson, #xnhybdm ->
 * GetFloatingYPXNHXXJson) + Views/SysChargeItem/Form.cshtml
 * (#sfxmmc/#gjybdm -> GetYbName, lx = sfdlCode) + SysMedicineRepo:
 * - GetFloatingYPXXJson (A266): Cqyb_ybItemCode zt=1 + tổ chức phiên,
 *   top 200, keyword khớp ypmc/ypdm/py/gjybdm/pzwh/ycmc; chọn dòng
 *   điền ypmc/ybdm/ypgg=gg/ycmc/py/ybdj/gjybdm/jxmc, zfxz=ybxz
 *   (EnumZFXZv2: 4 Loại A, 5 Loại B, còn lại Loại C như CASE SQL),
 *   ybbz=1. Bảng vắng -> repo catch trả null (không phải rỗng thật).
 * - GetFloatingYPXNHXXJson (A265): Gaxnh_S30 zt=1, keyword rỗng ->
 *   repo trả null nên client không gọi; chọn dòng điền xnhybdm=code.
 * - GetYbName (A273): Cqyb_ybxm zt=1 top 50, lx nhãn Vật tư khi
 *   sfdlCode 126/00000015/00000016 còn lại Hạng mục (repo hiện tại);
 *   chọn dòng điền py=pym/sfxmmc=xmmc/cxjje=ybxj/ybdm=dfybdm/
 *   gjybdm/ybbz=1.
 * - GetItemDetailsByCode (A269): Sys_ItemsDetail code theo name
 *   (TradePricePlus); view gốc chỉ còn đoạn comment lsj=pfj*code
 *   ("tự động sửa giá bán lẻ, Ôn Giang không cần") nên panel chỉ
 *   tra cứu + xem trước, KHÔNG tự sửa giá bán lẻ của form.
 * HOSP.API BaseController.Pharmacy SysMedicine_* cùng semantics,
 * tổ chức ép từ session; allowlist BFF đã có đủ 4 action ('any').
 */

const okFetch = (data: unknown) =>
  vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, data }),
  })) as unknown as MedicineBhytFetch & ReturnType<typeof vi.fn>;

describe('dot2407 A266 GetFloatingYPXXJson', () => {
  it('parse dòng BHYT + mapping điền form như SysMedicineAdd gốc', () => {
    const r = ybMedicinesFromRows([
      {
        ypmc: 'Paracetamol 500mg', ybdm: 'YB01', gg: '500mg', ycmc: 'NSX A',
        ypxz: 'Loại A', ybxz: '4', py: 'PCM', ybdj: 1500.5, gjybdm: 'GJ01',
        jxmc: 'Viên nén', pzwh: 'VD-1',
      },
    ]);
    expect(r.nullResult).toBe(false);
    expect(r.rows[0].ybdj).toBe(1500.5);
    expect(ybMedicineFill(r.rows[0])).toEqual({
      ypmc: 'Paracetamol 500mg', ybdm: 'YB01', ypgg: '500mg', ycmc: 'NSX A',
      py: 'PCM', ybdj: '1500.5', gjybdm: 'GJ01', jxmc: 'Viên nén',
      zfxz: '4', ybbz: '1',
    });
  });

  it('ybxz lạ/rỗng -> zfxz Loại C (6) như CASE SQL gốc, không đoán A/B', () => {
    const r = ybMedicinesFromRows([
      { ypmc: 'Thuốc X', ybxz: '9', ypxz: 'Loại C' },
      { ypmc: 'Thuốc Y', ybxz: null, ypxz: 'Loại C' },
      { ypmc: 'Thuốc Z', ybxz: 5, ypxz: 'Loại B' },
    ]);
    expect(r.rows.map((x) => ybMedicineFill(x).zfxz)).toEqual(['6', '6', '5']);
  });

  it('null (bảng BHYT vắng, repo catch) khác rỗng thật; dòng hỏng ném', () => {
    expect(ybMedicinesFromRows(null)).toEqual({ rows: [], nullResult: true });
    expect(ybMedicinesFromRows([])).toEqual({ rows: [], nullResult: false });
    expect(() => ybMedicinesFromRows({})).toThrow();
    expect(() => ybMedicinesFromRows([{ ybdm: 'YB01' }])).toThrow(); // thiếu ypmc
    expect(() => ybMedicinesFromRows([{ ypmc: 'A', ybdj: 'abc' }])).toThrow();
    expect(() => ybMedicinesFromRows([{ ypmc: 'A', ybdj: -1 }])).toThrow();
  });

  it('fetch gửi đúng action + keyword, lỗi server hiện nguyên văn', async () => {
    const f = okFetch([]);
    await fetchYbMedicines(f, '  para ');
    expect(String(f.mock.calls[0][0])).toContain('action=SysMedicine_GetFloatingYPXXJson');
    expect(String(f.mock.calls[0][0])).toContain('keyword=para');
    const bad = vi.fn(async () => ({
      ok: false, status: 502,
      json: async () => ({ ok: false, error: 'Lỗi danh mục BHYT' }),
    })) as unknown as MedicineBhytFetch;
    await expect(fetchYbMedicines(bad, 'x')).rejects.toThrow('Lỗi danh mục BHYT');
  });
});

describe('dot2407 A265 GetFloatingYPXNHXXJson', () => {
  it('parse XNH, isBase chỉ Có/Không/rỗng như CASE SQL', () => {
    const r = xnhFromRows([
      { name: 'Thuốc A', code: 'XNH01', dosageForm: 'Viên', isBase: 'Có' },
      { name: 'Thuốc B', code: 'XNH02', dosageForm: '', isBase: '' },
    ]);
    expect(r.rows.map((x) => x.code)).toEqual(['XNH01', 'XNH02']);
    expect(() => xnhFromRows([{ name: 'A' }])).toThrow(); // thiếu code điền xnhybdm
    expect(() => xnhFromRows([{ name: 'A', code: 'C', isBase: '1' }])).toThrow();
    expect(xnhFromRows(null).nullResult).toBe(true);
  });

  it('keyword rỗng không gọi mạng (repo gốc trả null), có keyword mới gọi', async () => {
    const f = okFetch([]);
    await expect(fetchXnhMedicines(f, '   ')).rejects.toThrow(/từ khóa/);
    expect(f).not.toHaveBeenCalled();
    await fetchXnhMedicines(f, 'xnh01');
    expect(String(f.mock.calls[0][0])).toContain('action=SysMedicine_GetFloatingYPXNHXXJson');
  });
});

describe('dot2407 A273 GetYbName', () => {
  it('nhãn lx theo sfdlCode như repo; parse + mapping điền hạng mục phí', () => {
    expect(lxLabelForSfdl('126')).toBe('Vật tư');
    expect(lxLabelForSfdl('00000015')).toBe('Vật tư');
    expect(lxLabelForSfdl('00000016')).toBe('Vật tư');
    expect(lxLabelForSfdl('01')).toBe('Hạng mục');
    expect(lxLabelForSfdl('')).toBe('Hạng mục');
    const r = ybNamesFromRows([
      {
        id: 7, xmmc: 'Khám bệnh', pym: 'KB', ybxj: 50000, dfybdm: 'DF01',
        gjybdm: 'GJ02', lx: 'Hạng mục', gg: '', dw: '', dj: '', pzwh: '',
        sccj: '', dfxmmc: '',
      },
    ]);
    expect(ybNameFill(r.rows[0])).toEqual({
      py: 'KB', sfxmmc: 'Khám bệnh', cxjje: '50000', ybdm: 'DF01',
      gjybdm: 'GJ02', ybbz: '1',
    });
  });

  it('dòng hỏng ném; fetch kèm lx=sfdlCode', async () => {
    expect(() => ybNamesFromRows([{ id: 0, xmmc: 'A' }])).toThrow();
    expect(() => ybNamesFromRows([{ id: 1 }])).toThrow(); // thiếu xmmc
    expect(() => ybNamesFromRows([{ id: 1, xmmc: 'A', ybxj: -5 }])).toThrow();
    expect(ybNamesFromRows(null).nullResult).toBe(true);
    const f = okFetch([]);
    await fetchYbNames(f, 'kham', '126');
    const url = String(f.mock.calls[0][0]);
    expect(url).toContain('action=SysMedicine_GetYbName');
    expect(url).toContain('keyword=kham');
    expect(url).toContain('lx=126');
  });
});

describe('dot2407 A269 GetItemDetailsByCode (TradePricePlus)', () => {
  it('parse {result} của HOSP.API, hệ số phải là số dương', () => {
    expect(coefficientFromData({ result: '1.05' })).toBe(1.05);
    expect(coefficientFromData({ result: 2 })).toBe(2);
    expect(coefficientFromData({ result: null })).toBeNull();
    expect(coefficientFromData(null)).toBeNull();
    expect(() => coefficientFromData({ result: 'abc' })).toThrow();
    expect(() => coefficientFromData({ result: '0' })).toThrow();
    expect(() => coefficientFromData({ result: '-1' })).toThrow();
    expect(() => coefficientFromData('1.05')).toThrow();
  });

  it('xem trước lsj = pfj * hệ số, làm tròn 4 số như đoạn gốc bị comment', () => {
    expect(retailPricePreview(10000, 1.05)).toBe(10500);
    expect(retailPricePreview(3333, 1.1)).toBe(3666.3);
    expect(() => retailPricePreview(-1, 1.05)).toThrow();
    expect(() => retailPricePreview(100, 0)).toThrow();
  });

  it('fetch gửi name=TradePricePlus mặc định như view gốc', async () => {
    const f = okFetch({ result: '1.05' });
    await expect(fetchTradePricePlus(f)).resolves.toBe(1.05);
    expect(String(f.mock.calls[0][0])).toContain('action=SysMedicine_GetItemDetailsByCode');
    expect(String(f.mock.calls[0][0])).toContain('name=TradePricePlus');
  });
});

describe('dot2407 wiring trang Thuốc', () => {
  it('page gắn panel, panel gọi đủ 4 action qua logic thuần', () => {
    const root = join(process.cwd(), 'src/app/du-lieu-co-ban/thuoc');
    const page = readFileSync(join(root, 'page.tsx'), 'utf8');
    const client = readFileSync(join(root, 'MedicineBhytClient.tsx'), 'utf8');
    const logic = readFileSync(join(root, 'medicine-bhyt.ts'), 'utf8');
    expect(page).toContain('MedicineBhytClient');
    for (const fn of ['fetchYbMedicines', 'fetchXnhMedicines', 'fetchYbNames', 'fetchTradePricePlus']) {
      expect(client).toContain(fn);
    }
    for (const action of [
      'SysMedicine_GetFloatingYPXXJson',
      'SysMedicine_GetFloatingYPXNHXXJson',
      'SysMedicine_GetYbName',
      'SysMedicine_GetItemDetailsByCode',
    ]) {
      expect(logic).toContain(action);
    }
    // Không tự sửa giá bán lẻ: panel chỉ xem trước (gốc đã comment bỏ).
    expect(client).toContain('không tự sửa giá bán lẻ');
  });
});
