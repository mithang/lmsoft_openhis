import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const doc = readFileSync(join(appRoot, 'docs/delete-base-web-mvc.md'), 'utf8');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/**
 * Xóa Web MVC web-base-web sau vòng 100/100, ma trận 112/112 mục PASS
 * live, parent kiểm chứng: thư mục gốc không còn, bản chụp fixture đủ
 * 138 tệp, compose/solution/SSO không còn trỏ cổng 5238, API giữ nguyên.
 */
describe('xóa Web MVC web-base-web sau vòng 100/100', () => {
  it('thư mục Web MVC gốc và hai script chạy đã gỡ khỏi cây mã', () => {
    expect(
      existsSync(join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Web')),
    ).toBe(false);
    expect(existsSync(join(repoRoot, 'run-base-web.sh'))).toBe(false);
    expect(existsSync(join(repoRoot, 'run-base-web-stg.sh'))).toBe(false);
  });

  it('bản chụp fixture đủ 138 tệp và bản kê khai đủ 138 dòng mã băm', () => {
    const snapshot = join(appRoot, 'fixtures/base-web-mvc-snapshot');
    expect(walk(snapshot)).toHaveLength(138);
    const manifest = readFileSync(
      join(appRoot, 'fixtures/base-web-mvc-manifest.sha256'),
      'utf8',
    )
      .trim()
      .split('\n');
    expect(manifest).toHaveLength(138);
    for (const line of manifest) {
      expect(line).toMatch(
        /^[0-9a-f]{64}  Newtouch\.HIS\.Base\/Newtouch\.HIS\.Base\.Web\//,
      );
    }
    const settings = JSON.parse(
      readFileSync(join(snapshot, 'appsettings.json'), 'utf8'),
    ) as Record<string, unknown>;
    expect(Object.keys(settings).sort()).toEqual([
      'AccessConfig',
      'AllowedHosts',
      'BusinessConfig',
      'BusinessDB',
      'Logging',
      'RedisConfig',
      'Token_ApiManage',
    ]);
  });

  it('compose, solution và SSO không còn trỏ Web MVC cổng 5238', () => {
    const compose = readFileSync(join(repoRoot, 'docker-compose.yml'), 'utf8');
    expect(compose).not.toContain('Newtouch.HIS.Base.Web.csproj');
    expect(compose).not.toContain('"5238:5238"');
    expect(compose).not.toMatch(/^ {2}baseweb:/m);

    const sln = readFileSync(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.sln'),
      'utf8',
    );
    expect(sln.match(/^Project\(/gm)).toHaveLength(2);
    expect(sln).not.toContain('Newtouch.HIS.Base.Web');
    expect(sln).toContain('Newtouch.HIS.Base.HOSP.API');
    expect(sln).toContain('Newtouch.HIS.Base.Infrastructure');

    const sso = readFileSync(
      join(repoRoot, 'Newtouch.HIS.SSO/HIS.SSO/appsettings.json'),
      'utf8',
    );
    expect(sso).toContain('"SiteBaseWebHost": "http://127.0.0.1:3538/"');
    expect(sso).not.toContain('127.0.0.1:5238');
  });

  it('HOSP.API và Infrastructure giữ nguyên sau khi xóa', () => {
    expect(
      existsSync(
        join(
          repoRoot,
          'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj',
        ),
      ),
    ).toBe(true);
    expect(
      existsSync(
        join(
          repoRoot,
          'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Newtouch.HIS.Base.Infrastructure.csproj',
        ),
      ),
    ).toBe(true);
    expect(
      existsSync(
        join(
          repoRoot,
          'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure.Tests',
        ),
      ),
    ).toBe(true);
  });

  it('tài liệu ghi đủ workflow, cổng xóa và residual, không ký tự CJK', () => {
    for (const heading of [
      '## 1. Planning (kế hoạch)',
      '## 2. Review (rà soát kế hoạch)',
      '## 3. Development (thực hiện)',
      '## 4. Testing (kiểm thử)',
      '## 5. Review (rà soát sau thực hiện)',
      '## 6. Publishing (xuất bản)',
    ]) {
      expect(doc).toContain(heading);
    }
    expect(doc).toContain('112/112 mục PASS live');
    expect(doc).toContain('100/100');
    expect(doc).toContain('không tự hợp nhất');
    expect(doc).toContain('đầy đủ dấu');
    expect(doc).not.toMatch(/[㐀-鿿]/);
  });
});
