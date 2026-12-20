import { describe, expect, it } from 'vitest';
import { buildRecordsCsv } from '@/lib/records-export-csv';

/** dot-2070: csvCell String(bool/Infinity/NaN) lọt 'true'/'Infinity' vào file xuất. */
describe('dot-2070 MRMS CSV rác thành ô trống', () => {
  it('bool/số không hữu hạn/object/mảng không hiện thô, dữ liệu thật giữ nguyên', () => {
    const csv = buildRecordsCsv([
      { BAH: 'BA01', ZYH: true, XM: Infinity, XB: NaN, NL: 40, CYKB: ['Khoa Noi'], MZZD: { x: 1 }, bazt: '2' },
      { BAH: 'BA02', ZYH: 'ZY02', XM: 'Infinity', NL: 0 },
    ]);
    expect(csv).not.toContain('true');
    expect(csv).not.toContain('NaN');
    expect(csv).not.toContain('[object Object]');
    expect(csv).not.toContain('Khoa Noi');
    // Chuỗi thật 'Infinity' giữ nguyên văn; số hữu hạn kể cả 0 giữ.
    expect(csv).toContain('BA02,ZY02,Infinity,,0,,,');
    expect(csv).toContain('BA01,,,,40,,,2');
  });
});
