import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-334: dot-303 chỉ xét chuỗi có dấu tiếng Việt nên chuỗi thuần Anh
// ("Token cho app mobile") và mã trường thô trong ngoặc (OrderNo/cfnm…)
// lọt. Quét literal + JSX text ở apps/*/src, mobile app/, packages/*/src;
// trừ Shell.tsx, test, comment, prop endpoint (mapping gốc, không hiển thị).
const root = join(process.cwd(), '..', '..');
const BANNED =
  /\b(BFF|JWT|endpoint|payload|staging|probe|snapshot|dashboard|pinyin|AppId|hard-ban|token|upload|demo|iframe|AuthCenter|UALogin|appsettings|captcha|methodcode|backend|portal|hardcode|fallback|sidebar|vendor|CheckPwd|workspace|editor|backup|offline|cache|metadata|parity|AllowAnonymous|Next\.js|barcode|BarCode|SecureStore|EXPO_PUBLIC|OrderNo|CardNo|VisitNo|PresId|OutDate|camera|note|money|mock)\b|app mobile|\.NET|dot-\d+|\((?:[a-z][a-zA-Z0-9_]{1,}(?:\s*\/\s*[a-z][a-zA-Z0-9_]*)?)\)/i;
const RAW_CODE_OK = /\((?:CODE128|BHYT|LIS|PACS|SSO|API|CSV|VND|VNeID|NVDA \/ VoiceOver|Base|CIS|EMR|Herp|MRMS|MRQC|OR|PDS|Sett|mã \d+)\)/g;

function displayed(file: string, source: string): string[] {
  const out: string[] = [];
  const noBlock = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const line of noBlock.split('\n')) {
    const s = line.trim();
    if (s.startsWith('//') || s.startsWith('*') || s.startsWith('import ')) continue;
    if (line.includes('className') || line.includes('testID') || line.includes('endpoint=')) continue;
    for (const m of line.matchAll(/(["'`])((?:\\.|(?!\1).)*?)\1/g)) {
      const c = m[2].replace(/\$\{[^{}]*\}/g, '').trim();
      if (c.length >= 3 && !c.startsWith('/') && !c.startsWith('@/') && !c.includes('${') && !/^\([a-z]+\)$/.test(c) && !c.includes('localStorage') && !/^[A-Za-z0-9_\-./:]+$/.test(c)) out.push(c);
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

describe('dot-334 nhãn tiếng Anh/mã thô hiển thị', () => {
  it('chuỗi hiển thị apps + mobile app + packages không còn thuật ngữ Anh/mã thô trong ngoặc', () => {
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
          const cleaned = c.replace(RAW_CODE_OK, '');
          const m = cleaned.match(BANNED);
          if (m) offenders.push(`${f.split('/nextjs/')[1]}: ${m[0]} :: ${c.slice(0, 120)}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('nhãn thay thế tiếng Việt hiện diện ở mẫu Sett/mobile/i18n', () => {
    const read = (p: string) => readFileSync(join(root, p), 'utf8');
    expect(read('apps/web-sett/src/components/OrderSearch.tsx')).toContain("'Số đơn hàng'");
    expect(read('apps/mobile/src/lib/blocked.ts')).toContain('Mã truy cập cho ứng dụng di động');
    expect(read('packages/i18n/src/vi.ts')).toContain('Dữ liệu thật từ BaseAPI qua máy chủ');
  });
});
