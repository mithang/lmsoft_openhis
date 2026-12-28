import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  auditCodeDisplay,
  auditDateDisplay,
  auditDateTimeDisplay,
} from '@/lib/audit-display';
import { organizeGridFromData } from '@/app/to-chuc/OrganizeLookup';

/**
 * dot-2690 (review126 slice6, X-23 audit columns/display residual).
 *
 * Planning: quét lại toàn bộ page config cột audit so lưới gốc
 * .cshtml (không chỉ đếm 41/68 dot-2632): mọi view trong
 * docs/views-matrix.md có cột audit name:'CreatorCode|CreateTime|
 * LastModifierCode|LastModifyTime' phải có đủ cột hiển thị ở page
 * đích (config name: hoặc render client component), kể cả lưới
 * phụ CommonLibrary 5 tab / OpenMedicine / Surgery (0 cột gốc).
 * Review (senior tự approve): kết quả quét = 0 lưới chính thiếu
 * cột so gốc (9 page tưởng thừa 2 cột mã audit là khớp biến thể
 * Views/ đủ 4, Areas/ chỉ 2 cột thời gian — không gỡ cột, không
 * thêm cột gốc không có; 8 page một phần + 19 page không cột giữ
 * triage dot-2632). Residual thật nằm ở hiển thị: audit-display
 * dot-2678 từ chối ISO có múi giờ (Z/+07:00) thành '—' dù là
 * instant hợp lệ (formatCellValue dùng chung đã quy về
 * Asia/Ho_Chi_Minh), và OrganizeLookup dateField cắt tiền tố
 * 10 ký tự nên giờ hỏng/múi giờ bị nuốt lặng lẽ trước khi
 * auditDateDisplay kiểm. Sửa: audit-display nhận ISO kèm múi
 * giờ và quy về giờ Việt Nam fail-closed (offset hỏng/ngày
 * không tồn tại vẫn '—'), OrganizeLookup giữ nguyên chuỗi để
 * helper kiểm trọn. Không chạm BaseCrudClient/dialog/notice/
 * session/strict validator, không đổi nhãn/thứ tự cột/payload.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const AUDIT = [
  'CreatorCode',
  'CreateTime',
  'LastModifierCode',
  'LastModifyTime',
] as const;

function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(appRoot, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(rel, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(rel);
  }
  return out;
}

/** Cột audit hiển thị thật: config name: hoặc render {x.<field>}. */
function displayColsIn(src: string): Set<string> {
  const out = new Set<string>();
  for (const c of AUDIT) {
    const camel = c[0].toLowerCase() + c.slice(1);
    if (src.includes(`name: '${c}'`)) out.add(c);
    if (new RegExp(`\\{[^}]*\\.${c}\\b`).test(src)) out.add(c);
    if (new RegExp(`\\{[^}]*\\.${camel}\\b`).test(src)) out.add(c);
  }
  return out;
}

function displayColsForPage(pageRel: string, seen = new Set<string>()): Set<string> {
  if (seen.has(pageRel)) return new Set();
  seen.add(pageRel);
  const src = read(pageRel);
  const out = displayColsIn(src);
  for (const m of src.matchAll(/from\s+'(\.[^']+|@\/[^']+)'/g)) {
    const imp = m[1];
    const base = imp.startsWith('@/')
      ? `src/${imp.slice(2)}`
      : relative(appRoot, join(appRoot, dirname(pageRel), imp));
    for (const cand of [`${base}.tsx`, `${base}.ts`, `${base}/index.tsx`]) {
      try {
        for (const c of displayColsForPage(cand, seen)) out.add(c);
      } catch {
        // import ngoài app (package) — không có cột audit page.
      }
    }
  }
  return out;
}

describe('dot-2690 X-23 quét page config so lưới gốc', () => {
  it('mọi view gốc có cột audit đều đủ cột hiển thị ở page đích (0 thiếu)', () => {
    const pages = new Map<string, string>();
    for (const p of walk('src/app', ['page.tsx'])) {
      const route = `/${dirname(relative('src/app', p))}`.replace('/.', '/');
      pages.set(route === '/.' ? '/' : route, p);
    }
    const rows = [
      ...read('docs/views-matrix.md').matchAll(
        /\| `(Newtouch[^`]+\.cshtml)` \| ([A-Z-]+) \| `?([^|`]+)`? \|/g,
      ),
    ];
    expect(rows.length).toBe(184);
    const missing: string[] = [];
    let checked = 0;
    for (const [, view, , destRaw] of rows) {
      const dest = destRaw.trim();
      if (!dest.startsWith('/')) continue;
      let page = pages.get(dest);
      if (!page) {
        for (const [route, p] of pages) {
          if (route.includes('[') && dest.startsWith(route.split('/[')[0])) {
            page = p;
            break;
          }
        }
      }
      if (!page) continue;
      const vs = readFileSync(
        join(
          repoRoot,
          view.replace(
            /^Newtouch\.HIS\.Base\/Newtouch\.HIS\.Base\.HOSP\.Web\//,
            'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/',
          ),
        ),
        'utf8',
      );
      const orig = AUDIT.filter((c) =>
        new RegExp(`name:\\s*['"]${c}['"]`).test(vs),
      );
      if (orig.length === 0) continue;
      checked += 1;
      const nxt = displayColsForPage(page);
      for (const c of orig) {
        if (!nxt.has(c)) missing.push(`${dest} thiếu ${c} (${view})`);
      }
    }
    expect(checked).toBeGreaterThan(50);
    expect(missing).toEqual([]);
  });

  it('lưới phụ: CommonLibrary 5 tab + OpenMedicine đủ 4, Surgery gốc 0 cột', () => {
    const tabs = read('src/components/CommonLibraryTabs.tsx');
    for (const c of AUDIT) {
      // sfdl/hc/sfxm/yzpc trong Tabs + yp ở page thư viện chung.
      expect(tabs.match(new RegExp(`name: '${c}'`, 'g'))).toHaveLength(4);
    }
    const lib = read('src/app/he-thong/thu-vien-chung/page.tsx');
    for (const c of AUDIT) expect(lib).toContain(`name: '${c}'`);
    const open = read('src/app/du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx');
    for (const c of AUDIT) expect(open).toContain(`name: '${c}'`);
    const surgery = readFileSync(
      join(
        repoRoot,
        'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysDiagnosis/Surgery.cshtml',
      ),
      'utf8',
    );
    for (const c of AUDIT) expect(surgery).not.toContain(`name: '${c}'`);
  });

  it('184 cấu hình cột audit giữ nguyên (49/48/44/43), hideInForm, không required', () => {
    const all = walk('src', ['.ts', '.tsx'])
      .map((f) => read(f))
      .join('\n');
    const field = (name: string) =>
      [...all.matchAll(new RegExp(`name:\\s*'${name}'[^}]*`, 'g'))].map(
        (m) => m[0],
      );
    expect(field('CreateTime')).toHaveLength(49);
    expect(field('LastModifyTime')).toHaveLength(48);
    expect(field('CreatorCode')).toHaveLength(44);
    expect(field('LastModifierCode')).toHaveLength(43);
    for (const name of AUDIT) {
      for (const cfg of field(name)) {
        expect(cfg).toContain('hideInForm: true');
        expect(cfg).not.toContain('required');
        expect(cfg).not.toContain('hideInTable');
      }
    }
  });
});

describe('dot-2690 audit-display ISO có múi giờ', () => {
  it('thời gian audit: Z/offset quy về Asia/Ho_Chi_Minh, không thành —', () => {
    expect(auditDateTimeDisplay('2026-12-01T01:00:00Z')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T08:00:00+07:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-11-30T20:30:00-05:00')).toBe(
      '01/12/2026 08:30:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T17:00:01.123Z')).toBe(
      '02/12/2026 00:00:01',
    );
    // Naive giữ nguyên như dot-2678 (giờ tường bệnh viện).
    expect(auditDateTimeDisplay('2026-12-01 08:00:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T00:00:00+07:00')).toBe(
      '01/12/2026',
    );
  });

  it('ngày audit: ISO múi giờ lấy ngày Việt Nam, hỏng vẫn —', () => {
    expect(auditDateDisplay('2026-11-30T20:00:00Z')).toBe('01/12/2026');
    expect(auditDateDisplay('2026-12-01T08:00:00+07:00')).toBe('01/12/2026');
    expect(auditDateDisplay('2026-02-30T08:00:00+07:00')).toBe('—');
    expect(auditDateDisplay('2026-12-01T25:00:00+07:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00+99:99')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00+07:60')).toBe('—');
    expect(auditDateTimeDisplay('2026-13-01T08:00:00Z')).toBe('—');
  });

  it('mã audit giữ fail-closed như dot-2678', () => {
    expect(auditCodeDisplay('000000')).toBe('000000');
    expect(auditCodeDisplay('  ')).toBe('—');
    expect(auditCodeDisplay(null)).toBe('—');
  });
});

describe('dot-2690 OrganizeLookup không cắt tiền tố ngày audit', () => {
  const row = (createTime: unknown, lastModifyTime: unknown) => ({
    rows: [
      {
        Id: 'org-1',
        Name: 'Cơ sở',
        Code: 'CS1',
        ShortName: '',
        CategoryCode: '',
        TelePhone: '',
        WeChat: '',
        Fax: '',
        Email: '',
        Address: '',
        Description: '',
        px: 1,
        zt: '1',
        CreateTime: createTime,
        LastModifyTime: lastModifyTime,
      },
    ],
    total: 1,
    records: 1,
    page: 1,
  });

  it('giữ nguyên chuỗi gốc để auditDateDisplay kiểm trọn (giờ/múi giờ)', () => {
    const page = organizeGridFromData(
      row('2026-11-30T20:00:00Z', '2026-12-01 25:00:00'),
    );
    expect(page.rows[0].createTime).toBe('2026-11-30T20:00:00Z');
    expect(auditDateDisplay(page.rows[0].createTime)).toBe('01/12/2026');
    // Giờ hỏng không bị cắt thành ngày hợp lệ giả.
    expect(auditDateDisplay(page.rows[0].lastModifyTime)).toBe('—');
  });
});
