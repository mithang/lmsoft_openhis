import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2040: ô lưới CisWorkspace truncate 240px cắt im lặng (không title,
// không panel chi tiết) — title phải mang đủ text đã format như EmrUi.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2040 web-cis truncate title', () => {
  it('td truncate có title = text đầy đủ', () => {
    const s = read('src/components/CisWorkspace.tsx');
    expect(s).toContain('const text = formatCellValue(workspaceCellArg(r[c], c, slug), c);');
    expect(s).toContain('className="max-w-[240px] truncate px-3 py-2 text-slate-800" title={text}');
  });
});
