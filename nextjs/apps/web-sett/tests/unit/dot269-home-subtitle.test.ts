import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const APPS = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
// Identifier kỹ thuật không được hiện ở subtitle/mô tả trang chủ.
// Giữ thuật ngữ chuẩn/tên sản phẩm: API, Sett.API, BaseAPI, DRG, MicroPay,
// F-API-01 (mã quyết), DCSoft, Menu, QC.
const BAN =
  /\b(JWT|BFF|endpoint|Endpoint|pinyin|yplx|server-side|Live|probe|appsettings|AppAP|localhost|inventory|LOOP|addendum|toast|Epic|Cerner|Athenahealth|Willow|SCM|READY|SDK|Echarts|staging|sidebar|backend|AuthCenter|jzId|crkdj|pfj|Sqdh|SSRS|Pattern|token)\b|dot-\d+|BuildLoginStatusOpr|GetMenuList|usp_|xt_[a-z_]+|SVC_[A-Z_]+|His\.NextJS|Report Server|\b401\b/;
const PROPS =
  /(?:description|desc|subtitle|placeholder|unlock|status|title|caption|name|endpoint)\s*[:=]\s*(?:\{\s*)?(["'`])((?:(?!\1).){3,}?)\1/g;

// Chuỗi có ký tự ngoài ASCII (tiếng Việt có dấu) — tránh regex ký tự điều khiển.
const hasNonAscii = (s: string) => [...s].some((ch) => ch.charCodeAt(0) > 127);

function displayStrings(src: string): string[] {
  const out: string[] = [];
  let inBlock = false;
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (inBlock) {
      if (line.includes('*/')) inBlock = false;
      continue;
    }
    if (t.startsWith('/*')) {
      if (!line.includes('*/')) inBlock = true;
      continue;
    }
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('import ')) continue;
    for (const m of line.matchAll(/>([^<>{}\n]{3,})</g)) out.push(m[1].trim());
    for (const m of line.matchAll(PROPS)) {
      // name/endpoint thuần code (không dấu cách/tiếng Việt) là mapping, không hiển thị.
      if (/^\s*(name|endpoint)\b/.test(m[0]) && !m[2].includes(' ') && !hasNonAscii(m[2])) continue;
      out.push(m[2]);
    }
    // Dòng chữ thuần JSX (đoạn mô tả nhiều dòng trong header/banner/thân trang).
    if (
      /^[A-ZÀ-Ỹa-zà-ỹ]/.test(t) &&
      t.includes(' ') &&
      /[à-ỹÀ-Ỹ]/.test(t) &&
      !/[={};]|=>|className|href=|key=/.test(t) &&
      !/^\w+:/.test(t) &&
      !t.includes("': '")
    ) {
      out.push(t);
    }
  }
  return out;
}

describe('dot-269 subtitle trang chủ', () => {
  it('subtitle/mô tả trang chủ 11 cổng không còn identifier kỹ thuật', () => {
    for (const app of APPS) {
      const file = join(process.cwd(), '..', app, 'src/app/page.tsx');
      const src = readFileSync(file, 'utf8');
      for (const s of displayStrings(src)) {
        expect(s, `${file}: "${s}" còn identifier kỹ thuật`).not.toMatch(BAN);
      }
    }
  });

  it('trang chủ Sett/Base không còn chữ cũ BuildLoginStatusOpr/GetMenuList/JWT/dot-160', () => {
    for (const app of ['web-sett', 'web-base-hosp', 'web-base-web']) {
      const src = readFileSync(join(process.cwd(), '..', app, 'src/app/page.tsx'), 'utf8');
      const shown = displayStrings(src).join('\n');
      expect(shown).not.toContain('BuildLoginStatusOpr');
      expect(shown).not.toContain('GetMenuList');
      expect(shown).toContain('Menu');
    }
  });
});
