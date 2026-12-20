/**
 * dot-1523 — residual dot-1516 (mobile): TotalNum/YYNum lịch trực web-sett
 * chuỗi rỗng hiện ô trống. Gốc: OutBookScheduleVO khai int, Sett.API Y009
 * select thẳng mz_ghpb_schedule qua SettDb.Read (DBNull -> null), jqGrid
 * Sett.Web so chuỗi '0' — giá trị tới web có thể số/chuỗi số/null/rỗng.
 * formatCountValue fail-closed '—' cho rỗng/chữ/object/bool/vô cực, giữ
 * 0 thật và số hợp lệ đếm vi-VN; áp nhất quán DoctorSchedule,
 * ShiftHandoverBoard (cùng dòng Y009) và cột parity TotalNum/YYNum
 * (/dang-ky-ngoai-tru, /dat-lich-kham). CSV giữ số thô cho Excel.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatCountValue } from '@/lib/booking-esb';
import { doctorScheduleToSection } from '@/lib/csv-export';

const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1523 formatCountValue (TotalNum/YYNum rỗng)', () => {
  it('rỗng/toàn khoảng trắng/null/undefined -> — (trước đây ô trống)', () => {
    expect(formatCountValue('')).toBe('—');
    expect(formatCountValue('   ')).toBe('—');
    expect(formatCountValue(null)).toBe('—');
    expect(formatCountValue(undefined)).toBe('—');
  });

  it('0 thật giữ nguyên 0, cả số lẫn chuỗi (gốc jqGrid so chuỗi 0)', () => {
    expect(formatCountValue(0)).toBe('0');
    expect(formatCountValue('0')).toBe('0');
    expect(formatCountValue(' 0 ')).toBe('0');
  });

  it('số và chuỗi số hợp lệ hiện đúng đếm vi-VN', () => {
    expect(formatCountValue(20)).toBe('20');
    expect(formatCountValue('20')).toBe('20');
    expect(formatCountValue(' 3 ')).toBe('3');
    expect(formatCountValue(1000)).toBe('1.000');
    expect(formatCountValue('1000')).toBe('1.000');
  });

  it('chữ/object/bool/NaN/Infinity -> —, không hiện chuỗi thô', () => {
    for (const v of ['không phải số', '20 người', NaN, Infinity, -Infinity, 'Infinity', '1e999', {}, [], true, false]) {
      expect(formatCountValue(v)).toBe('—');
    }
  });

  it('DoctorSchedule + ShiftHandoverBoard dùng helper cho cả 2 cột', () => {
    const doctor = src('components/DoctorSchedule.tsx');
    expect(doctor).toContain("formatCountValue(cell(r, 'TotalNum'))");
    expect(doctor).toContain("formatCountValue(cell(r, 'YYNum'))");
    expect(doctor).not.toContain("formatStatementValue(cell(r, 'TotalNum'))");
    const shift = src('components/ShiftHandoverBoard.tsx');
    expect(shift).toContain("formatCountValue(cell(r, 'TotalNum'))");
    expect(shift).toContain("formatCountValue(cell(r, 'YYNum'))");
    expect(shift).not.toContain("textCell(r, 'TotalNum')");
  });

  it('SettParityPanel: cột totalnum/yynum qua helper, cột khác giữ nguyên', () => {
    const panel = src('components/SettParityPanel.tsx');
    expect(panel).toContain("k === 'totalnum' || k === 'yynum'");
    expect(panel).toContain('return formatCountValue(v);');
    expect(panel).toContain('return formatCellValue(v, key);');
  });

  it('CSV lịch trực giữ số thô/null rỗng cho Excel, không đổi dữ liệu xuất', () => {
    const section = doctorScheduleToSection([
      { TotalNum: 30, YYNum: 0 },
      { TotalNum: null, YYNum: '' },
    ]);
    expect(section.rows[0][6]).toBe(30);
    expect(section.rows[0][7]).toBe(0);
    expect(section.rows[1][6]).toBe('');
    expect(section.rows[1][7]).toBe('');
  });
});
