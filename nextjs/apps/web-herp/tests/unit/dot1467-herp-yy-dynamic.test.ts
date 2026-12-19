import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { wrapHerpParamPayload } from '@/lib/herp-actions';
import {
  YY_CGMXZT_LABELS, YY_DCPSBS_LABELS, YY_FPZT_LABELS, YY_SFJJ_LABELS,
  YY_TOP_CODES, YY_VARIANTS, buildYyQuery, defaultYyValues, validateYySearch,
} from '@/lib/mua-hang-yy';

/**
 * dot-1467: tra-cuu YY động đúng gốc/backend.
 * Trước: HerpGridView action YyQuery + ô qybm phẳng, cột tự suy
 * tối đa 8; backend YyQueryRequest {yy, main} bỏ qybm (main rỗng),
 * mở trang không yy -> lỗi không hỗ trợ, 155/158 (chi tiết của
 * 154/157) bị đưa thành mã chọn trực tiếp.
 * Gốc: 9 view QueryYY* getPostData/colModel/guard; backend switch
 * 11 mã, main PurchaseMainYY*, trả OutputStructYY*.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

// OutputStructYY* thật (DTO OutputYY*.cs) — cột phải khớp đúng tập này.
const STRUCT: Record<string, string[]> = {
  '151': ['DDLX', 'DJTXF', 'DDMXBH', 'DDBH', 'SXH', 'YYJHDH', 'QYBM', 'PSDBM', 'CGLX', 'HCTBDM', 'HCXFDM', 'YYBDDM', 'PM', 'GG', 'XH', 'GGXHSM', 'DW', 'SCQY', 'CGGGXH', 'PSSM', 'CGSL', 'CGDJ', 'SFJJ', 'PSYQ', 'CWXX', 'DCPSBS', 'BZSM', 'CGFS', 'XTBM', 'SFHBSFW'],
  '152': ['DJTXF', 'QYBM', 'PSDBM', 'THDBH', 'THMXBH', 'SXH', 'CGLX', 'THLX', 'HCTBDM', 'HCXFDM', 'YYBDDM', 'PM', 'GG', 'XH', 'GGXHSM', 'DW', 'SCQY', 'CGGGXH', 'SCPH', 'SCRQ', 'YXRQ', 'PSMXTMLX', 'PSMXTM', 'THSL', 'THDJ', 'THYY', 'CGFS', 'XTBM', 'SFHBSFW'],
  '154': ['PSDBH', 'PSDH', 'QYBM', 'PSMXTS', 'PSDZT'],
  '155': ['PSMXBH', 'PSMXTMLX', 'PSMXTM', 'DDMXBH', 'YYJHDH', 'SXH', 'CWXX', 'XSDDH', 'HCTBDM', 'HCXFDM', 'YYBDDM', 'PM', 'GG', 'XH', 'GGXHSM', 'DW', 'SCQY', 'SCPH', 'SCRQ', 'YXRQ', 'PSL'],
  '157': ['FPBH', 'FPDM', 'FPH', 'FPRQ', 'FPHSZJE', 'QYBM', 'YYBM', 'PSDBM', 'CGLX', 'FPBZ', 'FPMXTS', 'FPZT'],
  '158': ['FPMXBH', 'SFWPSFP', 'WPSFPSM', 'SFCH', 'HCTBDM', 'HCXFDM', 'YYBDDM', 'GGXHSM', 'GLMXBH', 'XSDDH', 'SCPH', 'SCRQ', 'YXRQ', 'SPSL', 'WSDJ', 'HSDJ', 'SL', 'SE', 'HSJE', 'PFJ', 'LSJ', 'ZCZH'],
  '159': ['DDMXBH', 'CGMXZT', 'QYKC', 'CGMXSHYJ', 'CGDCLSM'],
  '160': ['FPBH', 'FPDM', 'FPH', 'FPZT'],
  '161': ['PSMXBH', 'PSMXZT', 'YYYTGS', 'YYYBGS', 'YSYTGS', 'YSYBGS'],
  '162': ['THMXBH', 'THMXZT', 'THDQYCLSM'],
  '164': ['QYBM', 'QYMC', 'QYDZ', 'LXR', 'LXDH'],
};

// PurchaseMainYY* thật trừ cursor *CXTJ (backend YyLoop tự phân
// trang) và DDBH YY151 (gốc gửi '' cố định, không có ô nhập).
const MAIN_FIELDS: Record<string, string[]> = {
  '151': ['QSRQ', 'JZRQ', 'DDLX', 'CGFS', 'DJTXF', 'QYBM', 'CGLX', 'DDMXBH'],
  '152': ['QSRQ', 'JZRQ', 'CGFS', 'DJTXF', 'QYBM', 'THDBH', 'THMXBH'],
  '154': ['QSRQ', 'JZRQ', 'QYBM', 'PSDH'],
  '155': ['PSDBH'],
  '157': ['QSRQ', 'JZRQ', 'FPDM', 'QYBM', 'FPH'],
  '158': ['FPBH'],
  '159': ['DDBH'],
  '160': ['QSRQ', 'JZRQ', 'FPDM', 'FPH'],
  '161': ['PSDBH'],
  '162': ['THDBH'],
  '164': ['QYBM', 'QYMC'],
};

describe('dot-1467 Herp YY dynamic', () => {
  it('9 mã chọn trực tiếp đúng 9 view gốc; 155/158 chỉ là chi tiết 154/157', () => {
    expect(YY_TOP_CODES).toEqual(['151', '152', '154', '157', '159', '160', '161', '162', '164']);
    expect(Object.keys(YY_VARIANTS).sort()).toEqual(Object.keys(STRUCT).sort());
    expect(YY_VARIANTS['154'].detail).toEqual({ code: '155', param: 'PSDBH' });
    expect(YY_VARIANTS['157'].detail).toEqual({ code: '158', param: 'FPBH' });
    for (const code of YY_TOP_CODES) {
      if (code !== '154' && code !== '157') expect(YY_VARIANTS[code].detail).toBeUndefined();
    }
  });

  it('cột mỗi mã khớp đúng OutputStructYY* (không slice 8, không cột trống)', () => {
    for (const [code, keys] of Object.entries(STRUCT)) {
      const cols = YY_VARIANTS[code].columns;
      expect(cols.map((c) => c.key), code).toEqual(keys);
      for (const col of cols) {
        expect(col.label.trim().length, `${code}.${col.key}`).toBeGreaterThan(0);
        expect(col.label, `${code}.${col.key}`).not.toBe(col.key);
      }
    }
    // Nhãn trùng đúng colModel gốc (PSDBH/PSDH, FPBH/FPH).
    expect(YY_VARIANTS['154'].columns.slice(0, 2).map((c) => c.label))
      .toEqual(['Số phiếu giao hàng', 'Số phiếu giao hàng']);
    expect(YY_VARIANTS['157'].columns[0].label).toBe('Số hóa đơn');
    expect(YY_VARIANTS['157'].columns[2].label).toBe('Số hóa đơn');
  });

  it('ô tìm mỗi mã đúng PurchaseMainYY* (bỏ cursor/DDBH rỗng cố định)', () => {
    for (const [code, fields] of Object.entries(MAIN_FIELDS)) {
      expect(YY_VARIANTS[code].searchFields.map((f) => f.name), code).toEqual(fields);
    }
  });

  it('formatter enum/switch đúng gốc gắn đúng cột', () => {
    const fmt = (code: string, key: string) =>
      YY_VARIANTS[code].columns.find((c) => c.key === key)?.format;
    expect(fmt('151', 'SFJJ')).toBe(YY_SFJJ_LABELS);
    expect(YY_SFJJ_LABELS).toEqual({ '0': 'Không cần gấp', '1': 'Cần gấp' });
    expect(fmt('151', 'DCPSBS')).toBe(YY_DCPSBS_LABELS);
    expect(YY_DCPSBS_LABELS).toEqual({ '0': 'Không cho phép', '1': 'Cho phép' });
    expect(fmt('159', 'CGMXZT')).toBe(YY_CGMXZT_LABELS);
    expect(YY_CGMXZT_LABELS['23']).toBe('Doanh nghiệp đã giao xong');
    expect(fmt('157', 'FPZT')).toBe(YY_FPZT_LABELS);
    expect(fmt('160', 'FPZT')).toBe(YY_FPZT_LABELS);
    expect(YY_FPZT_LABELS['30']).toBe('Đã thanh toán');
    // Select enum gốc có đủ option, value là mã số backend nhận.
    const ddlx = YY_VARIANTS['151'].searchFields.find((f) => f.name === 'DDLX');
    expect(ddlx?.options?.map((o) => o.value)).toEqual(['1', '2']);
    const cglx = YY_VARIANTS['151'].searchFields.find((f) => f.name === 'CGLX');
    expect(cglx?.options?.map((o) => o.value)).toEqual(['1', '2', '3', '9']);
  });

  it('buildYyQuery: chỉ trường đúng mã, ngày yyyyMMdd, bỏ rỗng/lạ', () => {
    expect(buildYyQuery('151', {
      QSRQ: '2026-12-01', JZRQ: '2026-12-20', DJTXF: '1', QYBM: ' py1 ',
      DDMXBH: '', FPH: 'lạ', DDMXBHCXTJ: 'cursor',
    })).toEqual({
      yy: '151', QSRQ: '20261201', JZRQ: '20261220', DJTXF: '1', QYBM: 'py1',
    });
    expect(buildYyQuery('155', { PSDBH: 'PSD1', QYBM: 'x' }))
      .toEqual({ yy: '155', PSDBH: 'PSD1' });
    expect(buildYyQuery('999', { QYBM: 'x' })).toEqual({ yy: '999' });
  });

  it('mặc định ngày đầu tháng -> hôm nay; mã không ngày thì rỗng', () => {
    const today = new Date(Date.UTC(2026, 11, 20, 12)); // 19:00 giờ VN
    expect(defaultYyValues('154', today)).toEqual({ QSRQ: '2026-12-01', JZRQ: '2026-12-20' });
    expect(defaultYyValues('159', today)).toEqual({});
    expect(defaultYyValues('164', today)).toEqual({});
  });

  it('guard gốc: DJTXF/đơn/phiếu bắt buộc, khoảng ngày >30, đúng câu gốc', () => {
    expect(validateYySearch('151', { QSRQ: '2026-12-01', JZRQ: '2026-12-20' }))
      .toBe('Vui lòng chọn bên lập chứng từ');
    expect(validateYySearch('152', { DJTXF: '2', QSRQ: '2026-11-01', JZRQ: '2026-12-20' }))
      .toBe('Ngày không được vượt quá 30 ngày');
    expect(validateYySearch('154', { QSRQ: '2026-12-01', JZRQ: '2026-12-31' })).toBeNull();
    expect(validateYySearch('159', {})).toBe('Vui lòng nhập số đơn mua sắm');
    expect(validateYySearch('161', { PSDBH: ' ' })).toBe('Vui lòng nhập số phiếu giao hàng');
    expect(validateYySearch('162', {})).toBe('Vui lòng nhập số phiếu trả hàng');
    expect(validateYySearch('164', {})).toBeNull();
    expect(YY_VARIANTS['164'].confirmWhenAllEmpty?.message)
      .toBe('Có xác nhận lấy toàn bộ thông tin doanh nghiệp không?');
  });

  it('BFF bọc phẳng vào main đúng whitelist mã, bỏ cursor/trường lạ', () => {
    expect(wrapHerpParamPayload('YyQuery', {
      yy: '151', QSRQ: '2026-12-01', JZRQ: '20261220', DJTXF: '1',
      QYBM: 'py1', DDMXBHCXTJ: 'cursor', FPH: 'lạ', qybm: 'cũ',
    })).toEqual({
      yy: '151',
      main: { QSRQ: '20261201', JZRQ: '20261220', DJTXF: '1', QYBM: 'py1' },
    });
    // Client cũ qybm thường map sang QYBM thay vì bị backend bỏ.
    expect(wrapHerpParamPayload('YyQuery', { yy: 'YY154', qybm: 'py2', PSDH: 'P1' }))
      .toEqual({ yy: 'YY154', main: { QYBM: 'py2', PSDH: 'P1' } });
    expect(wrapHerpParamPayload('YyQuery', { yy: '158', FPBH: 'FP1', QYBM: 'x' }))
      .toEqual({ yy: '158', main: { FPBH: 'FP1' } });
    // main có sẵn giữ nguyên; mã lạ để backend báo lỗi rõ.
    expect(wrapHerpParamPayload('YyQuery', { yy: '159', main: { DDBH: 'D1' } }))
      .toEqual({ yy: '159', main: { DDBH: 'D1' } });
    expect(wrapHerpParamPayload('YyQuery', { yy: '999', QYBM: 'x' }))
      .toEqual({ yy: '999', QYBM: 'x' });
    // Action khác không bị ảnh hưởng.
    expect(wrapHerpParamPayload('PurchaseGrid', { QYBM: 'x' })).toEqual({ QYBM: 'x' });
  });

  it('trang/component: động theo mã, không tự tải khi mở, chi tiết 155/158', () => {
    const page = read('src/app/mua-hang/tra-cuu/page.tsx');
    expect(page).toContain('<YyQueryView />');
    expect(page).not.toContain('HerpGridView');
    const view = read('src/components/YyQueryView.tsx');
    expect(view).toContain("action: 'YyQuery'");
    expect(view).toContain('YY_TOP_CODES');
    expect(view).toContain('validateYySearch');
    expect(view).toContain('confirmWhenAllEmpty');
    expect(view).toContain('variant.detail');
    // Gốc //gridList(): không useEffect tự gọi khi mở/đổi mã.
    expect(view).not.toContain('useEffect');
  });
});
