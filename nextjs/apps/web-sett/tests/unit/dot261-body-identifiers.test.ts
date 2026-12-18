import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const APPS = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
// Thuật ngữ chuẩn/tên sản phẩm được giữ trong thân trang.
const KEEP = new Set(['BaseAPI', 'MicroPay', 'PharmNet', 'AuthCenter', 'NextJS']);
const ID_RE =
  /(Sys_[A-Za-z]+|(?:xt|mz|zy|bl|mr|kf|wz|TB)_[A-Za-z_]+|btn[A-Z][A-Za-z]+|BLOCKED-[A-Z-]+|HARD-BAN|[A-Z][a-z]+(?:[A-Z][a-z]+){2,}|[a-z]+(?:[A-Z][a-z]+){2,})/g;
const PROPS =
  /(?:description|desc|subtitle|note|intro|help|hint|placeholder|label|text|message|detail|summary|emptyText|warning|unlock|status|badge|error|title|heading|caption|header|name|endpoint)\s*[:=]\s*(?:\{\s*)?(["'])((?:(?!\1).){3,}?)\1/g;

// Chuỗi có ký tự ngoài ASCII (tiếng Việt có dấu) — tránh regex ký tự điều khiển.
const hasNonAscii = (s: string) => [...s].some((ch) => ch.charCodeAt(0) > 127);

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return files(p);
    if (e.name === 'Shell.tsx') return [];
    return e.name.endsWith('.tsx') ||
      ['blocked.ts', 'cis-workspaces.ts', 'cis-write.ts'].includes(e.name)
      ? [p]
      : [];
  });
}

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
    if (t.startsWith('//') || t.startsWith('*')) continue;
    for (const m of line.matchAll(/>([^<>{}\n]{3,})</g)) out.push(m[1].trim());
    for (const m of line.matchAll(PROPS)) {
      // name/endpoint thuần code (không dấu cách/tiếng Việt) là mapping, không hiển thị.
      if (/^\s*(name|endpoint)\b/.test(m[0]) && !m[2].includes(' ') && !hasNonAscii(m[2])) continue;
      if (m[2].trim().startsWith('{')) continue; // placeholder JSON chức năng
      out.push(m[2]);
    }
  }
  return out;
}

describe('dot-261 identifier thân trang', () => {
  it('thân trang/mô tả 11 cổng không còn identifier gốc', () => {
    for (const app of APPS) {
      for (const file of files(join(process.cwd(), '..', app, 'src'))) {
        const src = readFileSync(file, 'utf8');
        for (const s of displayStrings(src)) {
          if (!s.includes(' ') && !hasNonAscii(s)) continue;
          for (const tok of s.match(ID_RE) ?? []) {
            expect(KEEP.has(tok), `${file}: "${s}" còn identifier ${tok}`).toBe(true);
          }
          expect(s, `${file}: "${s}" còn endpoint thô`).not.toMatch(/\b(POST|GET)\s+\/?api\//);
        }
      }
    }
  });

  it('điểm render CIS không hiện service/method/action gốc', () => {
    const ws = readFileSync(join(process.cwd(), '..', 'web-cis/src/components/CisWorkspace.tsx'), 'utf8');
    expect(ws).toContain('Dữ liệu thật từ nghiệp vụ gốc CIS.');
    expect(ws).not.toContain('{cfg.service}.{cfg.method}');
    const wf = readFileSync(join(process.cwd(), '..', 'web-cis/src/components/CisWriteForm.tsx'), 'utf8');
    expect(wf).not.toContain('Domain gốc: {cfg.service}');
    expect(wf).not.toContain('Ghi: ${cfg.action}');
  });
});
