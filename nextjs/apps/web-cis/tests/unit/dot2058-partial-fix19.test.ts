import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceCellText } from '@/lib/text-normalize';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2058 (verify54): Paralist IList<ReportPara{p}> mảng thật hiện
// tên tham số thay '—'/JSON thô; Paras/Tools/HeadIcon string VO gốc
// nên mảng/object ở đó vẫn '—' qua formatCellValue (không format riêng).
describe('dot-2058 CIS Paralist format riêng', () => {
  it('nối p thật, bỏ key khác/phần tử rác, rỗng -> —', () => {
    expect(workspaceCellText([{ p: 'zyh', orgId: 'x' }, { p: ' mzh ' }], 'Paralist')).toBe('zyh, mzh');
    expect(workspaceCellText([], 'Paralist')).toBe('—');
    expect(workspaceCellText([{ p: '  ' }, { q: 1 }, 'zyh', null, [{ p: 'a' }]], 'paralist')).toBe('—');
    expect(workspaceCellText([{ p: 1 }, { p: 'rq' }], 'Paralist')).toBe('rq');
  });
  it('cột khác/không phải mảng -> null lùi formatCellValue', () => {
    expect(workspaceCellText([{ p: 'zyh' }], 'Paras')).toBeNull();
    expect(workspaceCellText('zyh,mzh', 'Paralist')).toBeNull();
    expect(workspaceCellText(null, 'Paralist')).toBeNull();
    expect(workspaceCellText({ p: 'zyh' }, 'Paralist')).toBeNull();
  });
  it('CisWorkspace dùng workspaceCellText trước formatCellValue', () => {
    expect(read('src/components/CisWorkspace.tsx')).toContain(
      'workspaceCellText(r[c], c) ?? formatCellValue(workspaceCellArg(r[c], c, slug), c)',
    );
  });
});
