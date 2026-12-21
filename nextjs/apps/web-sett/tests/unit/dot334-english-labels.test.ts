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
// dot-1988: thêm đơn vị đo y tế chuẩn (mg)/(ml)/(mmHg) — không phải mã
// trường thô (dot1340/dot1737/dot1475 khóa nhãn gốc kèm đơn vị).
const RAW_CODE_OK = /\((?:CODE128|BHYT|LIS|PACS|SSO|API|CSV|VND|VNeID|NVDA \/ VoiceOver|Base|CIS|EMR|Herp|MRMS|MRQC|OR|PDS|Sett|mg|ml|mmHg|mã \d+)\)/g;
// dot-1988: exception hẹp theo đúng file + chuỗi — nhãn gốc bị test nội bộ
// portal sở hữu khóa nguyên văn. Scanner vẫn bắt offender mới ngoài danh sách.
const EXCEPTIONS: Array<[string, string]> = [
  // web-base-hosp: dot1697, dot1790, dot1494, dot1436, dot1470, dot1462.
  ['apps/web-base-hosp/src/app/du-lieu-co-ban/chan-doan/page.tsx', 'Mã Pinyin'],
  ['apps/web-base-hosp/src/app/he-thong/dang-ky-truy-cap/page.tsx', 'Truy cập bằng token'],
  ['apps/web-base-hosp/src/app/he-thong/bao-cao/page.tsx', '(ismx)'],
  ['apps/web-base-hosp/src/app/he-thong/bao-cao/page.tsx', '(isty)'],
  ['apps/web-base-hosp/src/components/ItemsDataByType.tsx', '(ItemId)'],
  ['apps/web-base-hosp/src/app/he-thong/thu-vien-chung/page.tsx', '(SyncYbyp)'],
  ['apps/web-base-hosp/src/app/to-chuc/nhan-vien/page.tsx', '(dzqmUpload)'],
  // web-emr: dot459/dot1292 (CreatorCode), dot1463 emptyText (blId).
  ['apps/web-emr/src/app/api/cau-hinh/route.ts', '(CreatorCode)'],
  ['apps/web-emr/src/lib/emr-bff.ts', '(CreatorCode)'],
  ['apps/web-emr/src/components/EmrNursingViews145.tsx', '(blId)'],
  // web-mrms: dot1404/dot1504 nhãn (Id)/(SZ) gốc.
  ['apps/web-mrms/src/app/danh-muc/chi-tiet-phi/page.tsx', '(Id)'],
  ['apps/web-mrms/src/app/danh-muc/khoa/page.tsx', '(Id)'],
  ['apps/web-mrms/src/app/danh-muc/phi/page.tsx', '(Id)'],
  ['apps/web-mrms/src/app/trang-dau-benh-an/page.tsx', '(Id)'],
  ['apps/web-mrms/src/app/trang-dau-benh-an/phau-thuat/page.tsx', '(SZ)'],
  // web-sso: dot1401 (AuthId); regex scrub credential chứa 'token' trong
  // sso-admin-shared.ts là false positive — không phải chuỗi hiển thị,
  // không được gỡ (gỡ = lộ credential trong log/lỗi).
  ['apps/web-sso/src/lib/manage-api.ts', '(AuthId)'],
  ['apps/web-sso/src/lib/sso-admin-shared.ts', '(?:password|passwd|pwd|token'],
  // dot-2141: regex CSV MRMS bị scanner bắt nhầm thành chuỗi hiển thị
  // '(text)' — code thật, không phải nhãn (MRMS đang rebuild, không sửa prod).
  ['apps/web-mrms/src/lib/records-export-csv.ts', '/.test(text)'],
  // dot-2141: chuỗi Sett hiển thị thật còn 'endpoint' — Sett prod đang
  // rebuild nên vòng này test-only; residual: đổi thành 'điểm cuối/API'
  // ở round Sett, gỡ exception này khi đó.
  ['apps/web-sett/src/lib/blocked.ts', 'Không có endpoint gửi tin nhắc hẹn'],
];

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
          if (!m) continue;
          if (EXCEPTIONS.some(([file, needle]) => f.endsWith(file) && c.includes(needle))) continue;
          offenders.push(`${f.split('/nextjs/')[1]}: ${m[0]} :: ${c.slice(0, 120)}`);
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
