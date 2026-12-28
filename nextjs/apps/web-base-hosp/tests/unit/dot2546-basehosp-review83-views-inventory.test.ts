import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2546 review83 slice1 (X-02): kiểm kê toàn bộ .cshtml HOSP.Web
 * (Views + Areas) và map từng view -> route Next / Details / shared /
 * dead-at-origin / blocked trong docs/views-matrix.md.
 *
 * Lock test recount thật từ filesystem gốc (đường dẫn tương đối repo
 * nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/...), không chép số:
 * - tập view trong matrix phải bằng đúng tập .cshtml trên đĩa, mỗi
 *   view đúng 1 dòng (thêm/xóa/đổi tên view gốc mà không cập nhật
 *   matrix thì FAIL có chủ đích);
 * - dòng PASS-REDIRECT phải khớp 1-1 bảng LEGACY_ROUTE_REDIRECTS
 *   (parse từ src/lib/legacy-route-redirects.ts) theo legacy path suy
 *   từ vị trí view (Views/<Ctrl>/<Action>, Areas/<Area>/Views/...);
 * - mọi đích route của PASS-REDIRECT/PARTIAL-ROUTE/DETAILS phải là
 *   page.tsx thật trong src/app;
 * - tổng bucket cộng đủ tổng view và khớp số ghi trong matrix.
 * Matrix không tự nâng trạng thái ma trận verify386: PARTIAL-ROUTE /
 * DETAILS / DEAD-AT-ORIGIN / BLOCKED giữ nguyên residual chờ
 * parent/user ký (nhóm 56 route kế thừa, Details-superset, BHYT).
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const webRel = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot';
const webRoot = join(repoRoot, ...webRel.split('/'));
const matrixPath = join(appRoot, 'docs', 'views-matrix.md');

function walk(dir: string, suffix: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, suffix));
    else if (entry.name.endsWith(suffix)) out.push(full);
  }
  return out;
}

// dot-3016: doc snapshot, map ve duong dan goc de khop matrix lich su.
const originRel =
  'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.' + 'Web';
const viewFiles = walk(webRoot, '.cshtml')
  .map((full) => `${originRel}/${relative(webRoot, full).split(sep).join('/')}`)
  .sort();
const matrix = existsSync(matrixPath) ? readFileSync(matrixPath, 'utf8') : '';

interface Row {
  view: string;
  bucket: string;
  destination: string;
  note: string;
}

const rows: Row[] = [];
for (const line of matrix.split('\n')) {
  const m = /^\| `([^`]+\.cshtml)` \| ([A-Z-]+) \| ([^|]+) \| ([^|]+) \|$/.exec(
    line.trim(),
  );
  if (m) {
    rows.push({
      view: m[1],
      bucket: m[2],
      destination: m[3].trim(),
      note: m[4].trim(),
    });
  }
}

function legacyPathOf(view: string): string | null {
  const rel = view.slice(originRel.length + 1, -'.cshtml'.length);
  const parts = rel.split('/');
  if (parts[0] === 'Areas' && parts.length === 5 && parts[2] === 'Views') {
    return `/${parts[1]}/${parts[3]}/${parts[4]}`;
  }
  if (parts[0] === 'Views' && parts.length === 3) {
    return `/${parts[1]}/${parts[2]}`;
  }
  return null;
}

const legacySrc = readFileSync(
  join(appRoot, 'src', 'lib', 'legacy-route-redirects.ts'),
  'utf8',
);
const legacy = new Map<string, { destination: string; matrixId: string }>();
for (const m of legacySrc.matchAll(
  /legacy: '([^']+)', destination: '([^']+)', matrixId: '([^']+)'/g,
)) {
  legacy.set(m[1], { destination: m[2], matrixId: m[3] });
}

const pageRoutes = new Set<string>();
for (const full of walk(join(appRoot, 'src', 'app'), 'page.tsx')) {
  const rel = relative(join(appRoot, 'src', 'app'), full)
    .split(sep)
    .join('/');
  const route = `/${rel.slice(0, -'/page.tsx'.length)}`.replace(/\/$/, '');
  pageRoutes.add(route === '' ? '/' : route);
}

const BUCKETS = [
  'PASS-REDIRECT',
  'PARTIAL-ROUTE',
  'DETAILS',
  'SHARED',
  'DEAD-AT-ORIGIN',
  'BLOCKED',
] as const;

describe('dot-2546 X-02 kiểm kê .cshtml Web gốc -> route Next', () => {
  it('docs/views-matrix.md tồn tại (FAIL-on-base khi chưa có)', () => {
    expect(existsSync(matrixPath)).toBe(true);
    expect(matrix).toContain('X-02');
    expect(matrix).toContain('090dc0349');
  });

  it('recount gốc: 184 = 131 Views + 53 Areas; 66 Index/51 Form/16 partial/8 Details', () => {
    expect(viewFiles).toHaveLength(184);
    const rels = viewFiles.map((v) => v.slice(originRel.length + 1));
    expect(rels.filter((r) => r.startsWith('Views/'))).toHaveLength(131);
    expect(rels.filter((r) => r.startsWith('Areas/'))).toHaveLength(53);
    const base = rels.map((r) => r.split('/').pop() ?? '');
    expect(base.filter((b) => b === 'Index.cshtml')).toHaveLength(66);
    expect(base.filter((b) => b === 'Form.cshtml')).toHaveLength(51);
    expect(base.filter((b) => b.startsWith('_'))).toHaveLength(16);
    expect(base.filter((b) => b === 'Details.cshtml')).toHaveLength(8);
    for (const s of [
      '**184**',
      '131 Views + 53 Areas',
      '66 Index / 51 Form / 16 partial / 8 Details',
    ]) {
      expect(matrix).toContain(s);
    }
  });

  it('matrix chứa đúng tập view trên đĩa, mỗi view đúng 1 dòng', () => {
    expect(rows.map((r) => r.view).sort()).toEqual(viewFiles);
    expect(new Set(rows.map((r) => r.view)).size).toBe(rows.length);
    for (const r of rows) {
      expect(BUCKETS).toContain(r.bucket);
      expect(r.note.length).toBeGreaterThan(0);
    }
  });

  it('bucket cộng đủ 184 và khớp số ghi trong matrix', () => {
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.bucket, (counts.get(r.bucket) ?? 0) + 1);
    expect([...counts.values()].reduce((a, b) => a + b, 0)).toBe(184);
    expect(counts.get('PASS-REDIRECT')).toBe(126);
    expect(counts.get('PARTIAL-ROUTE')).toBe(25);
    expect(counts.get('DETAILS')).toBe(7);
    expect(counts.get('SHARED')).toBe(16);
    expect(counts.get('DEAD-AT-ORIGIN')).toBe(9);
    expect(counts.get('BLOCKED')).toBe(1);
    for (const b of BUCKETS) {
      expect(matrix).toContain(`${b} ${counts.get(b)}`);
    }
  });

  it('PASS-REDIRECT khớp 1-1 LEGACY_ROUTE_REDIRECTS (legacy path + đích + matrixId)', () => {
    const pass = rows.filter((r) => r.bucket === 'PASS-REDIRECT');
    expect(pass).toHaveLength(legacy.size);
    const seen = new Set<string>();
    for (const r of pass) {
      const lp = legacyPathOf(r.view);
      expect(lp, r.view).not.toBeNull();
      const entry = legacy.get(lp as string);
      expect(entry, `${r.view} -> ${lp}`).toBeDefined();
      expect(r.destination).toBe(`\`${entry?.destination}\``);
      expect(r.note).toContain(entry?.matrixId);
      seen.add(lp as string);
    }
    expect(seen).toEqual(new Set(legacy.keys()));
  });

  it('đích route của PASS/PARTIAL/DETAILS là page.tsx thật; bucket còn lại không giả route', () => {
    for (const r of rows) {
      if (
        r.bucket === 'PASS-REDIRECT' ||
        r.bucket === 'PARTIAL-ROUTE' ||
        r.bucket === 'DETAILS'
      ) {
        const dest = r.destination.replace(/^`|`$/g, '');
        expect(pageRoutes.has(dest), `${r.view} -> ${dest}`).toBe(true);
      } else {
        expect(r.destination.startsWith('`/'), r.view).toBe(false);
      }
    }
  });

  it('Details: 8 view = 1 PASS-REDIRECT (Department) + 7 DETAILS chờ ký', () => {
    const details = rows.filter((r) => r.view.endsWith('/Details.cshtml'));
    expect(details).toHaveLength(8);
    expect(details.filter((r) => r.bucket === 'PASS-REDIRECT')).toHaveLength(1);
    expect(details.filter((r) => r.bucket === 'DETAILS')).toHaveLength(7);
    expect(
      details.find((r) => r.bucket === 'PASS-REDIRECT')?.view,
    ).toContain('Views/Department/Details.cshtml');
  });

  it('partial _*.cshtml: 15 SHARED + 1 BLOCKED BHYT (_YibaoCommonView)', () => {
    const partials = rows.filter((r) =>
      (r.view.split('/').pop() ?? '').startsWith('_'),
    );
    expect(partials).toHaveLength(16);
    expect(partials.filter((r) => r.bucket === 'SHARED')).toHaveLength(15);
    const blocked = partials.filter((r) => r.bucket === 'BLOCKED');
    expect(blocked).toHaveLength(1);
    expect(blocked[0].view).toContain('_YibaoCommonView.cshtml');
  });

  it('DEAD-AT-ORIGIN gồm Demo/DataMedicalInsurance + view mồ côi không action', () => {
    const dead = rows
      .filter((r) => r.bucket === 'DEAD-AT-ORIGIN')
      .map((r) => r.view);
    for (const frag of [
      'Views/Demo/Index.cshtml',
      'Views/Demo/Form.cshtml',
      'Views/DataMedicalInsurance/Index.cshtml',
      'Areas/Sys/Views/Organize/Applications.cshtml',
      'Views/Module/Organizes.cshtml',
      'Views/ModuleButton/CloneButton.cshtml',
      'Views/Role/Users.cshtml',
      'Views/SysChargeItem/ybbxblForm.cshtml',
      'Views/CommonLibrary/ChargeCategoryBase/Form.cshtml',
    ]) {
      expect(dead.some((v) => v.endsWith(frag)), frag).toBe(true);
    }
  });
});
