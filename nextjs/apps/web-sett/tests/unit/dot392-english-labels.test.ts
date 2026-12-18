import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-392: thuật ngữ Anh còn sót ngoài danh sách dot-363 (map/page/pageSize/
// trả code/push/List<..> JSON/status/messages/DONE/worklist/envelope/view gốc/
// PreView/migrate) trong
// chuỗi hiển thị. Quét literal + JSX text apps/*/src, mobile app/, packages;
// trừ Shell.tsx, test, comment, prop endpoint/testID/className.
const root = join(process.cwd(), '..', '..');
const BANNED =
  /map mã lỗi|Tham số page|trả code|API code|email \/ push|List<[^>]+> JSON|status\/messages|data=\[\]|DONE —|worklist|envelope|view gốc|PreView|để migrate|\(reg-record\)/i;

function displayed(file: string, source: string): string[] {
  const out: string[] = [];
  const noBlock = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const line of noBlock.split('\n')) {
    const s = line.trim();
    if (s.startsWith('//') || s.startsWith('*') || s.startsWith('import ')) continue;
    if (line.includes('className') || line.includes('testID') || line.includes('endpoint=')) continue;
    for (const m of line.matchAll(/(["'`])((?:\\.|(?!\1).)*?)\1/g)) {
      const c = m[2].replace(/\$\{[^{}]*\}/g, '').trim();
      if (c.length >= 3 && !c.startsWith('/') && !c.startsWith('@/') && !c.includes('${') && !/^[A-Za-z0-9_\-./:]+$/.test(c)) out.push(c);
    }
    if (file.endsWith('.tsx')) {
      for (const m of line.matchAll(/>([^<>{}\n=;()[\]]{2,250})</g)) out.push(m[1].trim());
    }
  }
  return out;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? ['__tests__', 'tests', 'node_modules', '.next', 'dist'].includes(e.name)
        ? []
        : walk(join(dir, e.name))
      : /\.(ts|tsx)$/.test(e.name) && e.name !== 'Shell.tsx' && !e.name.includes('.test.')
        ? [join(dir, e.name)]
        : [],
  );
}

describe('dot-392 nhãn tiếng Anh còn sót', () => {
  it('chuỗi hiển thị không còn map/page/trả code/push/List JSON/status/DONE/worklist', () => {
    const offenders: string[] = [];
    const dirs = [
      ...readdirSync(join(root, 'apps')).flatMap((a) =>
        a === 'mobile' ? [join(root, 'apps', a, 'src'), join(root, 'apps', a, 'app')] : [join(root, 'apps', a, 'src')],
      ),
      ...readdirSync(join(root, 'packages')).map((p) => join(root, 'packages', p, 'src')),
    ];
    for (const dir of dirs) {
      for (const f of walk(dir)) {
        if (f.endsWith('src/lib/env.ts')) continue;
        for (const c of displayed(f, readFileSync(f, 'utf8'))) {
          // Tên phím Tab/Shift/Enter là đúng nghĩa, không phải nhãn "tab".
          const cleaned = c.replace(/\b(Bấm|phím|Shift \+) Tab\b/g, '');
          const m = cleaned.match(BANNED);
          if (m) offenders.push(`${f.split('/nextjs/')[1]}: ${m[0]} :: ${c.slice(0, 120)}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('nhãn thay thế tiếng Việt hiện diện ở mẫu Base Web/Sett/CIS/MRQC', () => {
    const read = (p: string) => readFileSync(join(root, p), 'utf8');
    expect(read('apps/web-base-web/src/app/du-lieu-co-ban/ma-loi/page.tsx')).toContain('Danh sách ánh xạ mã lỗi');
    expect(read('apps/web-sett/src/lib/blocked.ts')).toContain('thông báo đẩy');
    expect(read('apps/web-cis/src/lib/cis-write.ts')).toContain('danh sách mã dạng JSON');
    expect(read('apps/web-mrqc/src/lib/blocked.ts')).toContain('Đã xong — danh sách hồ sơ thật');
  });
});
