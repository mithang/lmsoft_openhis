import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { patientVisitTimeText } from '@/lib/patient-visit';

// dot-2141 partial-fix95: thời gian lượt khám từng slice(0, 16) ISO
// thô (yyyy-MM-dd HH:mm, sentinel 0001/ngày không thật hiện nguyên
// như thời gian thật). Nay qua formatCellValue + guard lịch thật,
// trường hỏng lùi trường dự phòng, hết thì '—'.
describe('dot-2141 web-cis patient visit time', () => {
  it('ISO thật -> dd/MM/yyyy HH:mm:ss, nửa đêm -> chỉ ngày', () => {
    expect(patientVisitTimeText({ sj: '2026-12-21T08:30:45' })).toBe('21/12/2026 08:30:45');
    expect(patientVisitTimeText({ sj: '2026-12-21 08:30' })).toBe('21/12/2026 08:30:00');
    expect(patientVisitTimeText({ sj: '2026-12-21T00:00:00' })).toBe('21/12/2026');
  });

  it('sentinel/ngày không thật/giờ rác -> dự phòng rồi —', () => {
    expect(patientVisitTimeText({ sj: '0001-01-01T00:00:00' })).toBe('—');
    expect(patientVisitTimeText({ sj: '2026-02-30T08:00:00', ghsj: '2026-12-21T09:00:00' })).toBe(
      '21/12/2026 09:00:00',
    );
    expect(patientVisitTimeText({ sj: '2026-12-21T99:99:99' })).toBe('—');
    expect(patientVisitTimeText({ sj: '   ', ryrq: '2026-12-20T07:15:00' })).toBe('20/12/2026 07:15:00');
    expect(patientVisitTimeText({})).toBe('—');
    expect(patientVisitTimeText({ sj: 12345, ghsj: null })).toBe('—');
  });

  it('chuỗi không ISO-shaped giữ nguyên (không giấu dữ liệu lạ)', () => {
    expect(patientVisitTimeText({ sj: '21/12/2026 08:30' })).toBe('21/12/2026 08:30');
  });

  it('component dùng helper, không còn slice ISO thô', () => {
    const s = readFileSync(join(process.cwd(), 'src/components/PatientVisitResults.tsx'), 'utf-8');
    expect(s).toContain('patientVisitTimeText(row)');
    expect(s).not.toContain('slice(0, 16)');
  });
});
