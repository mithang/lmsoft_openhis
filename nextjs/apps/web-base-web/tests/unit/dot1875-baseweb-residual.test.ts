import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) =>
    v === null || v === undefined || v === '' ? '—' : String(v),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { cellDisplayValue, type BaseField } from '@/components/BaseCrudClient';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1875 — residual valueLabels: quét toàn trang BaseWeb, còn
 * đúng 4 field select có options tĩnh hiện bảng mà thiếu
 * valueLabels nên ô bảng hiện mã thô (0/1/2…) thay nhãn:
 * danh-muc-thu-phi mzzybz/ssdj/ybbz + danh-muc-thuoc ybbz.
 * Nhãn lấy nguyên options form gốc (SysChargeItem/Form ssdj
 * 1-4 Phẫu thuật cấp, ybbz 1 Có/0 Không; SysMedicineAdd ybbz
 * như vậy) và formatter lưới gốc mzzybz SysMedicine/Index
 * (0 Chung/1 Ngoại trú/2 Nội trú/còn lại Khác — trang thuốc
 * đã có valueLabels này từ trước, nay hạng mục phí khớp).
 * ssdj/ybbz rỗng giữ '—' (không khai '' — gốc không có nhãn
 * cho rỗng, ssdj bị xóa rỗng khi không phải phẫu thuật).
 * Chỉ hiển thị, không đổi form/payload. Không mở
 * flCode/badlCode/nbdlCode/isKss/kssId, không đụng
 * Application keyword/sn onkeyup, pin formFields giữ 8.
 */
const PHI = 'src/app/danh-muc-thu-phi/page.tsx';
const THUOC = 'src/app/danh-muc-thuoc/page.tsx';

const MZ_LABELS = { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Khác' };
const SSDJ_LABELS = {
  '1': 'Phẫu thuật cấp 1',
  '2': 'Phẫu thuật cấp 2',
  '3': 'Phẫu thuật cấp 3',
  '4': 'Phẫu thuật cấp 4',
};
const YBBZ_LABELS = { '1': 'Có', '0': 'Không' };

describe('dot-1875 valueLabels select còn sót mzzybz/ssdj/ybbz', () => {
  it('provenance: formatter mzzybz lưới SysMedicine + options ssdj/ybbz form gốc', () => {
    const grid = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicine/Index.cshtml',
    );
    expect(grid).toContain("label: 'Cờ ngoại trú/nội trú', name: 'mzzybz'");
    expect(grid).toContain('return "Chung";');
    expect(grid).toContain('return "Ngoại trú";');
    expect(grid).toContain('return "Nội trú";');
    expect(grid).toContain('return "Khác";');
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysChargeItem/Form.cshtml',
    );
    expect(form).toContain('<select id="ssdj" name="ssdj"');
    expect(form).toContain('<option value="1">Phẫu thuật cấp 1</option>');
    expect(form).toContain('<option value="4">Phẫu thuật cấp 4</option>');
    expect(form).toContain('<select id="ybbz" name="ybbz"');
    expect(form).toContain('<option value="1">Có</option>');
    expect(form).toContain('<option value="0">Không</option>');
    const add = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    expect(add).toContain('<select id="ybbz" name="ybbz"');
    expect(add).toContain('<option value="1">Có</option>');
    expect(add).toContain('<option value="0">Không</option>');
  });

  it('FE exact: 4 field có valueLabels đúng nhãn, options/form giữ nguyên', () => {
    const phi = read(PHI);
    expect(phi).toContain(
      "valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Khác' }",
    );
    expect(phi).toContain(
      "valueLabels: { '1': 'Phẫu thuật cấp 1', '2': 'Phẫu thuật cấp 2', '3': 'Phẫu thuật cấp 3', '4': 'Phẫu thuật cấp 4' }",
    );
    expect(phi).toContain("valueLabels: { '1': 'Có', '0': 'Không' }");
    expect(read(THUOC)).toContain("valueLabels: { '1': 'Có', '0': 'Không' }");
    // Không đổi required/options gốc của 4 field.
    expect(phi).toContain("{ name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true");
    expect(phi).toContain("{ name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true");
  });

  it('cellDisplayValue: nhãn đúng, rỗng ssdj/ybbz giữ —, mã lạ giữ nguyên', () => {
    const f = (name: string, valueLabels: Record<string, string>) =>
      ({ name, valueLabels }) as Pick<BaseField, 'name' | 'valueLabels'>;
    expect(cellDisplayValue(f('mzzybz', MZ_LABELS), '0')).toBe('Chung');
    expect(cellDisplayValue(f('mzzybz', MZ_LABELS), '2')).toBe('Nội trú');
    expect(cellDisplayValue(f('mzzybz', MZ_LABELS), '')).toBe('Khác');
    expect(cellDisplayValue(f('mzzybz', MZ_LABELS), null)).toBe('Khác');
    expect(cellDisplayValue(f('ssdj', SSDJ_LABELS), '3')).toBe('Phẫu thuật cấp 3');
    expect(cellDisplayValue(f('ssdj', SSDJ_LABELS), '')).toBe('—');
    expect(cellDisplayValue(f('ybbz', YBBZ_LABELS), '1')).toBe('Có');
    expect(cellDisplayValue(f('ybbz', YBBZ_LABELS), '0')).toBe('Không');
    expect(cellDisplayValue(f('ybbz', YBBZ_LABELS), null)).toBe('—');
    expect(cellDisplayValue(f('ybbz', YBBZ_LABELS), '9')).toBe('9');
  });

  it('pin formFields=8, blocked vắng ở 2 trang sửa', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.split('formFields(config.fields)').length - 1).toBe(8);
    for (const p of [PHI, THUOC]) {
      const s = read(p);
      for (const banned of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(s).not.toContain(`{ name: '${banned}'`);
      }
    }
  });
});
