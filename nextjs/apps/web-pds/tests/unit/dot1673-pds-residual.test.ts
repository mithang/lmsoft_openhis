import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1673 (stacked dot-1670 b5c48f13d) — fix-forward verify dot-1665
 * CONDITIONAL mục (3) + residual cxjje:
 * (1) Assert dot1665 selectList.not.toContain('LastModifyTime') quá
 *     rộng: d.LastModifyTime nằm trong CASE tính isSynch trước FROM
 *     nên vitest sẽ đỏ dù code đúng (SELECT không trả cột output
 *     LastModifyTime). Đã thu hẹp về x.LastModifyTime/alias trong
 *     chính test dot1665, giữ guard CreatorCode/LastModifierCode/px.
 *     Mục (4) verify dot-1665 / mục (2) verify dot-1661 (option rỗng
 *     emptyOptionLabel luôn hiện) đã sửa ở dot-1670 — ancestor của
 *     vòng này, ghim lại điều kiện render ở đây.
 * (2) cxjje: formatter gốc SysMedicine/Index cxjje==0||null -> "0.00",
 *     FE trước hiện '0' cho 0. Nay labels { '0': '0.00' } qua cơ chế
 *     ParityColumn.labels có sẵn; null vẫn '—' (không bịa số 0 cho dữ
 *     liệu thiếu — khác gốc có chủ đích, ghi từ dot-1665), giá trị
 *     khác 0 giữ formatCellValue chung như cũ.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1673 PDS fix-forward verify dot-1665 + cxjje 0.00', () => {
  it('SQL: d.LastModifyTime trong CASE isSynch + cột output audit/px dot-1687', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    const start = svc.indexOf(
      'public IList<SysMedicineVO> GetPaginationList(string organizeId',
    );
    const block = svc.slice(start, svc.indexOf('GetPaginationListdm', start));
    const selectList = block.slice(0, block.indexOf('FROM'));
    // Provenance vì sao assert cũ đỏ: chuỗi trần LastModifyTime có mặt
    // trước FROM nhưng chỉ là toán hạng so sánh trong CASE isSynch.
    expect(selectList).toContain('d.LastYBUploadTime >= d.LastModifyTime then');
    expect(selectList).toContain('end isSynch');
    // dot-1687 đảo guard vắng mặt thành hiện diện x.* (không nới).
    for (const field of [
      'x.CreatorCode', 'x.LastModifierCode', 'x.LastModifyTime', 'x.px',
    ]) {
      expect(selectList).toContain(field);
    }
  });

  it('test dot1665 đã thu hẹp assert, không còn guard trần LastModifyTime', () => {
    const t1665 = readApp('tests/unit/dot1665-pds-residual.test.ts');
    expect(t1665).toContain("'x.LastModifyTime'");
    expect(t1665).toContain("expect(selectList).toContain('d.LastModifyTime then');");
    // Guard cũ quá rộng đã mất; dot-1687 guard hiện diện x.* thay thế.
    expect(t1665).not.toContain("'LastModifierCode', 'LastModifyTime', 'x.px'");
    expect(t1665).toContain("'x.CreatorCode', 'x.LastModifierCode', 'x.LastModifyTime', 'x.px',");
  });

  it('cxjje=0 hiện 0.00 đúng formatter gốc, null giữ —', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    expect(view).toContain("label: 'Giá trần BHYT', name: 'cxjje'");
    expect(view).toContain('if (cxjje == 0 || cxjje == null) {');
    expect(view).toContain('return "0.00";');
    const page = readApp('src/app/danh-muc-he-thong/page.tsx');
    expect(page).toContain(
      "{ key: 'cxjje', header: 'Giá trần BHYT', align: 'right', labels: { '0': '0.00' } }",
    );
    // Không defaultLabel cho cxjje: null/rỗng không bịa 0.00.
    expect(page).not.toContain("labels: { '0': '0.00' }, defaultLabel");
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain(
      'if (col.labels && col.labels[s] !== undefined) return col.labels[s];',
    );
    // Mirror displayValue cho cột cxjje (labels 0 -> 0.00, không defaultLabel).
    const mirror = (v: unknown): string => {
      if (v === null || v === undefined || v === '') return '—';
      const labels: Record<string, string> = { '0': '0.00' };
      const s = String(v);
      return labels[s] !== undefined ? labels[s] : s;
    };
    expect(mirror(0)).toBe('0.00');
    expect(mirror('0')).toBe('0.00');
    expect(mirror(null)).toBe('—');
    expect(mirror('')).toBe('—');
    expect(mirror(1500)).toBe('1500');
  });

  it('option rỗng emptyOptionLabel dot-1670 đã gồm trong ancestor', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain(
      ") : (f.emptyOptionLabel || !(filters[f.name] ?? '')) &&",
    );
    expect(panel).toContain(
      '<option value="">{f.emptyOptionLabel ?? \'Vui lòng chọn\'}</option>',
    );
  });
});
