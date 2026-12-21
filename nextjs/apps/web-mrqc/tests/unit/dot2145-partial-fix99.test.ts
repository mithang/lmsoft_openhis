import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { objectRows } from '@/lib/code-match';

/**
 * dot-2145 partial-fix99 (verify139): client MRQC chi kiem
 * Array.isArray(json.data) roi setRows/setTypes/setTemplates tran
 * (17 mang o 10 component) — dong null/so/chuoi/bool/mang long vo
 * render (row.<field>, buildBllxTree t.Bllx,
 * dedupeRowsByTrimmedCode row[field]) hoac dem thanh dong that.
 * Spec BFF doi chieu: moi endpoint cac client nay goi deu qua
 * typedRows/applyRows BFF fail-closed (dot-2248 dao loc lang
 * dot-2120/dot-2113: dong rac nem loi 502) — dong hop le luon
 * la object khong phai mang. objectRows loc cung chuan (mau
 * objectRows CIS/bffObjectRows Sett): giu dong object that nguyen
 * thu tu, bo dong rac; khong phai mang hoac co dong ma 0 dong
 * object -> null de caller bao loi tai thay vi rong gia; mang
 * rong that giu [] (ket luan empty cu).
 */
describe('dot-2145 web-mrqc objectRows loc dong rac BFF', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('giu dong object that nguyen thu tu, bo null/so/chuoi/bool/mang long', () => {
    const a = { Id: '1' };
    const b = { Id: '2' };
    expect(objectRows([a, null, 1, 'x', true, [b], undefined, b])).toEqual([a, b]);
    expect(objectRows([])).toEqual([]);
  });

  it('khong phai mang hoac toan dong rac -> null (fail-closed, khong rong gia)', () => {
    for (const v of [null, undefined, {}, 'x', 1, true]) expect(objectRows(v)).toBeNull();
    expect(objectRows([null, 'x', [1]])).toBeNull();
  });

  it('17 mang client qua objectRows, khong con set tran json.data/data.types', () => {
    // [file, so lan goi objectRows<...>(]
    const files: [string, number][] = [
      ['src/components/DonXinClient.tsx', 1],
      ['src/components/HangMucClient.tsx', 3],
      ['src/components/PatientSearch.tsx', 1],
      ['src/components/StaffByDuty.tsx', 1],
      ['src/components/SysConfigClient.tsx', 1],
      ['src/components/TinNhanClient.tsx', 2],
      ['src/components/ManageBrowse.tsx', 1],
      ['src/components/ChamDiemClient.tsx', 3],
      ['src/components/BllxTree.tsx', 2],
      ['src/components/HangMucTypes.tsx', 2],
    ];
    let total = 0;
    for (const [rel, n] of files) {
      const s = read(rel);
      expect(s.match(/objectRows</g), rel).toHaveLength(n);
      expect(s, rel).not.toContain('setRows(json.data)');
      expect(s, rel).not.toContain('setDoctors(json.data)');
      expect(s, rel).not.toContain('setTypes(data.types)');
      expect(s, rel).not.toContain('setTemplates(data.templates)');
      expect(s, rel).not.toContain('setData(data)');
      expect(s, rel).not.toContain('return json.data;');
      total += n;
    }
    expect(total).toBe(17);
  });

  it('spec BFF: typedRows/applyRows fail-closed strict (dot-2248, khong loc lang)', () => {
    const manage = read('src/lib/manage-api.ts');
    expect(manage).toContain('export function typedRows');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('Không có dòng dữ liệu hợp lệ');
    const mrqc = read('src/lib/mrqc-api.ts');
    expect(mrqc).toContain('const applyRows = z.array(MedicalApplySchema);');
    expect(mrqc).not.toContain("!!r && typeof r === 'object' && !Array.isArray(r)");
  });
});
