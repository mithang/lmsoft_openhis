import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1907 CIS residual (stacked dot-1900 d7f02e63f, base V2.2
 * 544f734ca): verify dot-1900 chưa xuất hiện khi mở vòng và trước
 * commit nên không fix-forward bắt buộc từ verify đó.
 * Ứng viên OutpReg ghrq xét riêng theo kiểu ngày thật: ghrq là ngày
 * đăng ký (OutpRegSchema nullableStr manage-api, chuỗi vendor
 * yyyy-MM-dd HH:mm:ss như sortOutpReg), không phải boolean thật.
 * Ô cũ truyền thẳng non-string vào formatCellValue nên boolean hiện
 * 'Có'/'Không', mảng/object hiện JSON thô ở cột Ngày đăng ký.
 * Chuẩn hoá normalizeYplxCode như birth/ryrq dot-1863: ngày thật
 * (kể cả đệm) giữ chuỗi cho formatCellValue, số hữu hạn giữ như
 * nullableStr BFF, sai kiểu thành null -> '—'.
 * Không blanket: LisPacs cellValue (yjbz boolean thật) +
 * CatalogClient boolean chủ đích + ô generic CisWorkspace/
 * Patient360 cell() (khóa cột không cố định, boolean có thể thật)
 * giữ nguyên; RealMenu/chon-co-so/DRG/sett-query/F-API-01/KcApply/
 * menu numeric không chạm; widen outpRegTotalFee dot-1795 và
 * userCellText dot-1900 giữ nguyên.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Đối số đưa vào formatCellValue: cũ (non-string truyền thẳng) vs mới.
const oldArg = (v: unknown) =>
  typeof v === 'string' ? v.trim() || null : (v ?? null);
const newArg = (v: unknown) => normalizeYplxCode(v) || null;

describe('dot-1907 OutpReg ghrq ô ngày chuẩn hoá', () => {
  it('sai kiểu: đối số mới null (—), cũ boolean/mảng/object thô', () => {
    for (const bad of [true, false, ['2026-01-10'], { x: 1 }, NaN, Infinity, null, undefined, '   ']) {
      expect(newArg(bad), String(bad)).toBeNull();
    }
    // formatCellValue(true/false) = 'Có'/'Không' như displayText,
    // formatCellValue(mảng/object) = JSON.stringify thô.
    expect(oldArg(true)).toBe(true);
    expect(displayText(oldArg(true))).toBe('Có');
    expect(displayText(oldArg(false))).toBe('Không');
    expect(JSON.stringify(oldArg(['2026-01-10']))).toBe('["2026-01-10"]');
    expect(JSON.stringify(oldArg({ x: 1 }))).toBe('{"x":1}');
  });

  it('ngày thật giữ nguyên cho formatCellValue, đệm trim, số hữu hạn giữ', () => {
    expect(newArg('2024-10-22 11:25:35')).toBe('2024-10-22 11:25:35');
    expect(newArg(' 2026-12-20 01:00:00 ')).toBe('2026-12-20 01:00:00');
    expect(newArg('2026-01-10')).toBe('2026-01-10');
    // nullableStr BFF ép số hữu hạn thành chuỗi; client nhất quán.
    expect(newArg(0)).toBe('0');
    expect(oldArg(' 2026-12-20 01:00:00 ')).toBe('2026-12-20 01:00:00');
  });

  it('source-lock: ghrq qua normalizeYplxCode, cấm blanket còn nguyên', () => {
    const outp = src('components/OutpRegSearch.tsx');
    // dot-1987: ghrq chuẩn hoá ở displayRows trước khi hiện.
    expect(outp).toContain('ghrq: normalizeYplxCode(r.ghrq) || null');
    expect(outp).toContain(
      "<td className={tdCls}>{formatCellValue(r.ghrq, 'ghrq')}</td>",
    );
    expect(outp).not.toContain('r.ghrq ?? null');
    // Boolean thật/chủ đích + ô generic ngoài phạm vi không đổi.
    expect(src('components/LisPacsBrowser.tsx')).toContain(
      "key: 'yjbz', header: 'Có yêu cầu'",
    );
    expect(src('components/LisPacsBrowser.tsx')).toContain(
      'return displayText(v);',
    );
    expect(src('components/CatalogClient.tsx')).toContain(
      "if (typeof value === 'boolean') return value ? 'Có' : 'Không';",
    );
    // dot-1913 phân xử từng cột CisWorkspace: chỉ cột ngày/tên/mã
    // chứng minh được qua workspaceCellArg, không blanket ô generic.
    expect(src('components/CisWorkspace.tsx')).toContain(
      'workspaceCellText(r[c], c) ?? formatCellValue(workspaceCellArg(r[c], c, slug), c)', // dot-2058
    );
    expect(src('components/PatientRecord360Search.tsx')).toContain(
      "return formatCellValue(typeof v === 'string' ? v.trim() || null : v, key);",
    );
    // Tiền lệ birth/ryrq + widen dot-1795 + userCellText dot-1900.
    expect(src('components/InpatientInfoSearch.tsx')).toContain(
      'birth: normalizeYplxCode(foundRow.birth) || null',
    );
    expect(src('components/InpatientInfoSearch.tsx')).toContain(
      "{field('Ngày sinh', formatCellValue(row.birth, 'birth'))}",
    );
    expect(src('lib/outp-reg.ts')).toContain('ghf?: unknown;');
    expect(src('app/nguoi-dung/UsersClient.tsx')).toContain('userCellText');
    expect(src('lib/manage-api.ts')).toContain('ghrq: nullableStr,');
  });
});
