// dot-1557: BaseHosp residual chac chan select ybbz/ssdj + mzzybz i18n
// (xep chong dot-1546 982c1f1d9). Goc HOSP.Web: grid SysChargeItem/
// SysMedicine/CommonLibrary Index KHONG co cot ybbz/ssdj; nhan chac
// chan o select form: SysChargeItem/Form.cshtml:37-43 ssdj 1-4 Phau
// thuat cap 1-4 + :115-119 ybbz 1 Co/0 Khong; CommonLibrary/
// ChargeItemForm.cshtml:33-39 + :111-115 cung nhan; SysMedicine/
// SysMedicineAdd.cshtml:176-180 ybbz 1 Co/0 Khong. Entity string
// (SysChargeItem{,Base}Entity ssdj/ybbz, SysMedicineProperty{,Base}
// Entity ybbz). Truoc dot nay: cot bang Next.js (danh-muc-thu-phi/
// vat-tu/hang-muc-phi ssdj+ybbz, danh-muc-thuoc/thuoc ybbz) hien ma
// tho 0/1/1-4 vi helper dot-1546 chi map mzzybz/dllb; MedicineDetail
// Cờ BHYT cung ma tho. Sua hep: helper doi ten knownSelectCellLabel
// mo them dung ybbz/ssdj theo options tung field + ybbzLabelClient
// o MedicineDetail. mzzybz i18n: giu per-field options (khoa duoc
// nghia rieng) + mzzybzLabelClient, KHONG dua vao i18n toan cuc
// formatCellValue (se ep Chung cho khoa duoc + pha dot-1364).
// Khong dung uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { knownSelectCellLabel } from '../../src/components/BaseCrudClient';
import { mzzybzLabelClient } from '../../src/components/ChargeItemSearch';
import { ybbzLabelClient } from '../../src/components/MedicineDetail';
import { formatCellValue } from '../../../../packages/i18n/src/format';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hospView = (rel: string) =>
  read(join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views', rel));

const YBBZ = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Có' },
  { value: '0', label: 'Không' },
];
const SSDJ = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Phẫu thuật cấp 1' },
  { value: '2', label: 'Phẫu thuật cấp 2' },
  { value: '3', label: 'Phẫu thuật cấp 3' },
  { value: '4', label: 'Phẫu thuật cấp 4' },
];
const YBBZ_FIELD =
  "{ name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }";
const SSDJ_FIELD =
  "{ name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phẫu thuật cấp 1' }, { value: '2', label: 'Phẫu thuật cấp 2' }, { value: '3', label: 'Phẫu thuật cấp 3' }, { value: '4', label: 'Phẫu thuật cấp 4' }] }";

describe('dot-1557 ybbz/ssdj khong con raw + mzzybz i18n BaseHosp', () => {
  it('goc: select form ybbz/ssdj dung nhan, grid goc khong co cot nay', () => {
    for (const form of ['SysChargeItem/Form.cshtml', 'CommonLibrary/ChargeItemForm.cshtml']) {
      const src = hospView(form);
      expect(src).toContain('<option value="1">Phẫu thuật cấp 1</option>');
      expect(src).toContain('<option value="4">Phẫu thuật cấp 4</option>');
      expect(src).toContain('<option value="1">Có</option>');
      expect(src).toContain('<option value="0">Không</option>');
    }
    const med = hospView('SysMedicine/SysMedicineAdd.cshtml');
    expect(med).toContain('<select id="ybbz" name="ybbz" class="form-control required">');
    expect(med).toContain('<option value="1">Có</option>');
    for (const idx of ['SysChargeItem/Index.cshtml', 'SysMedicine/Index.cshtml', 'CommonLibrary/Index.cshtml']) {
      const src = hospView(idx);
      expect(src).not.toContain("name: 'ybbz'");
      expect(src).not.toContain('name: "ybbz"');
      expect(src).not.toContain("name: 'ssdj'");
      expect(src).not.toContain('name: "ssdj"');
    }
  });

  it('helper: ybbz/ssdj map dung options, so/chuoi deu khop', () => {
    expect(knownSelectCellLabel('ybbz', '1', YBBZ)).toBe('Có');
    expect(knownSelectCellLabel('ybbz', 0, YBBZ)).toBe('Không');
    expect(knownSelectCellLabel('ssdj', '1', SSDJ)).toBe('Phẫu thuật cấp 1');
    expect(knownSelectCellLabel('ssdj', 4, SSDJ)).toBe('Phẫu thuật cấp 4');
  });

  it('helper discriminating: select khac/rong/la/khong options -> undefined', () => {
    // dot-1566 supersede: zfxz nay map theo options (test dot1566 khoa);
    // dot-1579 supersede tiep: zbz/yjbmjb nay map (test dot1579 khoa);
    // select an cot (mbqx/zjlx) ngoai allowlist van giu ma nhu cu.
    expect(knownSelectCellLabel('mbqx', '1', [{ value: '1', label: 'Cá nhân' }])).toBeUndefined();
    expect(knownSelectCellLabel('zjlx', '1', [{ value: '1', label: 'CMND/CCCD' }])).toBeUndefined();
    expect(knownSelectCellLabel('ybbz', '', YBBZ)).toBeUndefined();
    expect(knownSelectCellLabel('ybbz', null, YBBZ)).toBeUndefined();
    expect(knownSelectCellLabel('ssdj', '9', SSDJ)).toBeUndefined();
    expect(knownSelectCellLabel('ssdj', '1', undefined)).toBeUndefined();
  });

  it('mzzybz i18n: per-field giu nghia khoa duoc, client label dung, i18n toan cuc khong ep', () => {
    const khoaDuoc = [
      { value: '', label: '==Vui lòng chọn==' },
      { value: '0', label: 'Không phát thuốc' },
      { value: '3', label: 'Dùng chung ngoại trú/nội trú' },
    ];
    expect(knownSelectCellLabel('mzzybz', '0', khoaDuoc)).toBe('Không phát thuốc');
    expect(mzzybzLabelClient('0')).toBe('Chung');
    expect(mzzybzLabelClient('1')).toBe('Ngoại trú');
    expect(mzzybzLabelClient('2')).toBe('Nội trú');
    expect(mzzybzLabelClient(null)).toBe('—');
    expect(mzzybzLabelClient('9')).toBe('9');
    // khong dua mzzybz/ybbz vao STATUS_LABELS toan cuc (dot-1364 giu nguyen)
    expect(formatCellValue('2', 'mzzybz')).toBe('2');
    expect(formatCellValue('1', 'ybbz')).toBe('1');
    expect(formatCellValue('1', 'ssdj')).toBe('1');
  });

  it('trang bang: field ybbz/ssdj options dung goc, khong hideInTable', () => {
    for (const rel of ['du-lieu-co-ban/danh-muc-thu-phi', 'du-lieu-co-ban/vat-tu', 'thanh-toan/hang-muc-phi']) {
      expect(page(rel)).toContain(YBBZ_FIELD);
      expect(page(rel)).toContain(SSDJ_FIELD);
    }
    for (const rel of ['du-lieu-co-ban/danh-muc-thuoc', 'du-lieu-co-ban/thuoc']) {
      expect(page(rel)).toContain(YBBZ_FIELD);
    }
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('knownSelectCellLabel(c.key, row[c.key], c.options)');
    expect(client).not.toContain('mzzybzDllbCellLabel');
  });

  it('MedicineDetail: Cờ BHYT hien Co/Khong, la/rong fallback ma goc/gach', () => {
    expect(ybbzLabelClient('1')).toBe('Có');
    expect(ybbzLabelClient('0')).toBe('Không');
    expect(ybbzLabelClient(1)).toBe('Có');
    expect(ybbzLabelClient('9')).toBe('9');
    expect(ybbzLabelClient(null)).toBe('—');
    expect(ybbzLabelClient(undefined)).toBe('—');
    const detail = read(join(appRoot, 'src/components/MedicineDetail.tsx'));
    expect(detail).toContain("field('Cờ BHYT', ybbzLabelClient(row.ybbz), 'medicine-detail-ybbz')");
  });

  it('khong dung uploadYB/ReportUrl: khoa-phong + bao-cao giu nguyen', () => {
    expect(page('to-chuc/khoa-phong')).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    expect(page('he-thong/bao-cao')).toContain('ReportClient'); // dot-2401: cay GetReportTree trong report.ts
  });
});
