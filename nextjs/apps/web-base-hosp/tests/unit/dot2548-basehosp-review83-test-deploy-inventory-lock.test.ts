import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2548 review83 (X-35 test + X-34 port/deploy): khóa inventory
 * test/deploy của web-base-hosp khớp filesystem + config thật.
 * docs/test-deploy-matrix.md là nguồn số; thêm/xóa test file, đổi cổng,
 * đổi standalone/health mà không cập nhật ma trận thì FAIL có chủ đích.
 * Chỉ đọc file tĩnh — không login/DB/deploy/build nặng.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const docPath = join(appRoot, 'docs', 'test-deploy-matrix.md');
const doc = existsSync(docPath) ? readFileSync(docPath, 'utf8') : '';
const readme = readFileSync(join(appRoot, 'README.md'), 'utf8');

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
}

function countDecls(files: string[], dir: string): number {
  let total = 0;
  for (const file of files) {
    const source = readFileSync(join(dir, file), 'utf8');
    total += (source.match(/^\s*(?:it|test)(?:\.each)?\s*\(/gm) ?? []).length;
  }
  return total;
}

/** Số máy-đọc trong ma trận: dòng `| \`key\` | 123 |`. */
function docCount(key: string): number {
  const match = doc.match(new RegExp(`\\|\\s*\`${key}\`\\s*\\|\\s*(\\d+)\\s*\\|`));
  return match ? Number(match[1]) : -1;
}

const CROSS_CUTTING = [
  'a11y', 'session', 'sso', 'csrf', 'culture', 'decimal', 'health',
  'config', 'static', 'inventory', 'mirror', 'vietnamese', 'legacy',
  'forbidden', 'error-pages', 'pagination', 'bff', 'api-auth',
  'service-token', 'pharmacy-token', 'cookie', 'allowlist', 'security',
  'revoke', 'response-code', 'dead-stub', 'clientsdata', 'crosscut',
  'home', 'login', 'notice', 'blocked', 'diagnose', 'required-fields',
  'select-fields', 'date-fields', 'number-fields', 'textarea',
  'email-validation', 'error-mapping', 'int-param', 'coerce-param',
  'fmt-payload', 'truncate', 'text-fix', 'base-hosp-text', 'static-text',
  'guard',
];

function familyOf(file: string): string {
  if (file.includes('review83-test-deploy')) return 'family-inventory-lock';
  if (/review\d+/.test(file)) return 'family-review-parity';
  if (file.includes('partial-fix') || file === 'dot2032-partial.test.ts') {
    return 'family-partial-fix';
  }
  if (file.includes('residual')) return 'family-residual';
  if (
    ['typed-row', 'schema', 'shape', 'ack-schema'].some((k) =>
      file.includes(k),
    )
  ) {
    return 'family-typed-schema';
  }
  if (CROSS_CUTTING.some((k) => file.includes(k))) {
    return 'family-cross-cutting';
  }
  return 'family-domain-early';
}

const unitDir = join(appRoot, 'tests', 'unit');
const e2eDir = join(appRoot, 'tests', 'e2e');
const unitFiles = listFiles(unitDir).filter((f) => f.endsWith('.test.ts'));
const e2eFiles = listFiles(e2eDir);
const e2eSpecs = e2eFiles.filter((f) => f.endsWith('.spec.ts'));
const fixtureFiles = readdirSync(join(appRoot, 'tests', 'fixtures'), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) =>
    listFiles(join(appRoot, 'tests', 'fixtures', entry.name)),
  );

describe('dot-2548 X-35/X-34 test+deploy inventory lock', () => {
  it('ma trận tồn tại, README link tới, ghi rõ không tự promote X-34/X-35', () => {
    expect(doc.length).toBeGreaterThan(0);
    expect(readme).toContain('docs/test-deploy-matrix.md');
    expect(doc).toContain('không tự promote');
    expect(doc).toContain('X-34');
    expect(doc).toContain('X-35');
  });

  it('đếm unit/e2e/fixture thật khớp số trong ma trận', () => {
    expect(docCount('unit-files')).toBe(unitFiles.length);
    expect(docCount('unit-test-decls')).toBe(countDecls(unitFiles, unitDir));
    expect(docCount('e2e-spec-files')).toBe(e2eSpecs.length);
    expect(docCount('e2e-test-decls')).toBe(countDecls(e2eSpecs, e2eDir));
    expect(docCount('e2e-support-files')).toBe(
      e2eFiles.length - e2eSpecs.length,
    );
    expect(docCount('fixture-files')).toBe(fixtureFiles.length);
  });

  it('mọi unit file thuộc đúng 1 họ, tổng họ = tổng unit', () => {
    const families = [
      'family-review-parity',
      'family-domain-early',
      'family-partial-fix',
      'family-cross-cutting',
      'family-residual',
      'family-typed-schema',
      'family-inventory-lock',
    ];
    let sum = 0;
    for (const family of families) {
      const actual = unitFiles.filter((f) => familyOf(f) === family).length;
      expect(docCount(family), family).toBe(actual);
      sum += actual;
    }
    expect(sum).toBe(unitFiles.length);
  });

  it('runner config thật: vitest unit, Playwright Firefox 3533 workers=1', () => {
    const vitest = readFileSync(join(appRoot, 'vitest.config.ts'), 'utf8');
    const playwright = readFileSync(
      join(appRoot, 'playwright.config.ts'),
      'utf8',
    );
    const pkg = JSON.parse(
      readFileSync(join(appRoot, 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string> };
    expect(vitest).toContain("include: ['tests/unit/**/*.test.ts']");
    expect(playwright).toContain('http://127.0.0.1:3533');
    expect(playwright).toContain('workers: 1');
    expect(playwright).toContain('Desktop Firefox');
    expect(pkg.scripts.test).toBe('vitest run');
    expect(pkg.scripts['test:e2e']).toBe('playwright test');
    expect(pkg.scripts.dev).toContain('--port 3533');
    expect(pkg.scripts.start).toContain('--port 3533');
    expect(doc).toContain('BASEHOSP_E2E_PASSWORD');
  });

  it('deploy thật: standalone, staging 3533, health liveness, gate RAM', () => {
    const nextConfig = readFileSync(join(appRoot, 'next.config.ts'), 'utf8');
    const health = readFileSync(
      join(appRoot, 'src', 'app', 'api', 'health', 'route.ts'),
      'utf8',
    );
    const launcher = readFileSync(
      join(repoRoot, 'nextjs', 'deploy', 'run-next-portal.sh'),
      'utf8',
    );
    expect(nextConfig).toContain("output: 'standalone'");
    expect(health).toContain("app: 'web-base-hosp', port: 3533");
    expect(health).toContain("'Cache-Control': 'no-store'");
    expect(launcher).toContain('web-base-hosp) port=3533');
    expect(launcher).toContain('.next/standalone/apps/$app');
    for (const needle of [
      '127.0.0.1:3533',
      '/api/health',
      '--max-old-space-size=1024',
      '1400MB',
      'flock',
      'BUILD_ID',
      'NEXT_PUBLIC_*',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('X-34 gốc: HOSP.Web net6.0, HOSP.API net8.0; heavy gate chưa tự nhận PASS', () => {
    const webCsproj = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base',
        'Newtouch.HIS.Base.HOSP.Web',
        'Newtouch.HIS.Base.HOSP.Web.csproj',
      ),
      'utf8',
    );
    const apiCsproj = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base',
        'Newtouch.HIS.Base.HOSP.API',
        'Newtouch.HIS.Base.HOSP.API.csproj',
      ),
      'utf8',
    );
    expect(webCsproj).toContain('<TargetFramework>net6.0</TargetFramework>');
    expect(apiCsproj).toContain('<TargetFramework>net8.0</TargetFramework>');
    expect(doc).toContain('net6.0');
    expect(doc).toContain('net8.0');
    expect(doc).toContain('chưa chạy full');
  });
});
