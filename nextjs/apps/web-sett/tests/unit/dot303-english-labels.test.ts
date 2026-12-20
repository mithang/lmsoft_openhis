import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const DIA =
  /[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const BANNED =
  /\b(BFF|JWT|endpoint|payload|staging|probe|snapshot|dashboard|pinyin|server-side|client-side|AppId|HospAdmin|BLOCKED-NO-API|hard-ban|token|module|upload|admin|demo|iframe|domain service|AuthCenter|WebAPI\.Manage|API\.Manage|HOSP\.API|Herp\.API|MRMS\.API|PDS\.API|OR\.API|CIS\.API|EMR\.API|MRQC\.API|UALogin|appsettings|captcha|Sys_Config|methodcode|localhost-trust|backend|app mobile|portal|user|Account|null|hardcode|fallback|sidebar|session|form|check-in|vendor|inline|CheckPwd|MsgQueue|workspace|editor|backup|offline|cache|metadata|parity|render|domain|app-token|AllowAnonymous|OrganizeId|Next\.js|His\.NextJS|svc-nextjs)\b|menu thật|menu tĩnh|bản \.NET|gốc \.NET|dot-\d+|Get[A-Z][A-Za-z]{3,}|Sys_[A-Za-z]+/i;

function displayedStrings(file: string, source: string): string[] {
  const out: string[] = [];
  const noBlock = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const line of noBlock.split('\n')) {
    const s = line.trim();
    if (s.startsWith('//') || s.startsWith('*')) continue;
    for (const m of line.matchAll(/(["'`])((?:\\.|(?!\1).)*?)\1/g)) {
      let c = m[2];
      if (m[1] !== '`' && c.includes('\n')) continue;
      c = c.replace(/\$\{[^{}]*\}/g, '');
      if (c.includes('${') && !c.includes('}')) c = c.split('${')[0];
      if (/listAction|formAction|submitAction|fields:\s*\[/.test(c)) continue;
      if (DIA.test(c)) out.push(c);
    }
    if (file.endsWith('.tsx')) {
      for (const m of line.matchAll(/>([^<>{}\n=;()[\]]{2,250})</g)) {
        if (DIA.test(m[1])) out.push(m[1]);
      }
      // JSX text thuần nhiều dòng: dòng bắt đầu bằng chữ, không phải code
      if (
        s &&
        !'<{}/=*[\'"'.includes(s[0]) &&
        DIA.test(s) &&
        !s.includes('=') &&
        !s.endsWith(';') &&
        !s.includes('*/') &&
        // dot-1985: dòng code kèm comment cuối dòng (vd
        // '++seqRef.current; // dot-1692: ...') không phải chữ hiển thị.
        !s.includes('//') &&
        !/^(if|return|const|let|for|while)\b/.test(s) &&
        !s.includes('.trim()') &&
        !/^\w+:\s*['"`]/.test(s)
      ) {
        let jsx = s;
        for (let i = 0; i < 5; i++) jsx = jsx.replace(/\{[^{}]*\}/g, '');
        out.push(jsx);
      }
    }
  }
  return out;
}

describe('dot-303 nhãn tiếng Anh hiển thị', () => {
  it('chuỗi hiển thị tiếng Việt không còn identifier kỹ thuật tiếng Anh', () => {
    const offenders: string[] = [];
    for (const app of readdirSync(apps).filter((a) => a.startsWith('web-') || a === 'mobile')) {
      const walk = (d: string): string[] =>
        readdirSync(d, { withFileTypes: true }).flatMap((e) =>
          e.isDirectory()
            ? e.name === '__tests__'
              ? []
              : walk(join(d, e.name))
            : /\.(ts|tsx)$/.test(e.name) && e.name !== 'Shell.tsx' && !e.name.includes('.test.')
              ? [join(d, e.name)]
              : [],
        );
      for (const f of walk(join(apps, app, 'src'))) {
        if (f.endsWith('src/lib/env.ts')) continue;
        for (const c of displayedStrings(f, readFileSync(f, 'utf8'))) {
          const m = c.match(BANNED);
          if (m) offenders.push(`${app} ${f.split('/src/')[1]}: ${m[0]} :: ${c.slice(0, 120)}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('nhãn thay thế tiếng Việt hiện diện ở mẫu Sett/Base/mobile', () => {
    const read = (p: string) => readFileSync(join(apps, p), 'utf8');
    expect(read('web-sett/src/components/ItemizedStatement.tsx')).toContain(
      'Không kết nối được máy chủ, vui lòng thử lại',
    );
    expect(read('web-base-hosp/src/lib/blocked.ts')).toContain('chưa có điểm cuối API cho cổng mới');
    expect(read('mobile/src/lib/blocked.ts')).toContain('ứng dụng di động');
  });
});
