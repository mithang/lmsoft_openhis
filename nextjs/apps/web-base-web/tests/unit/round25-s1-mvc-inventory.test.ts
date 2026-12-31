import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const webRoot = join(appRoot, 'fixtures/base-web-mvc-snapshot');
const doc = readFileSync(
  join(appRoot, 'docs/round25-s1-mvc-inventory.md'),
  'utf8',
);

/** Liệt kê đệ quy tệp, bỏ qua bin/obj/node_modules (không phải tệp đã theo dõi). */
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'bin' || name === 'obj' || name === 'node_modules') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function countLines(file: string): number {
  const buf = readFileSync(file);
  if (buf.length === 0) return 0;
  let lines = 0;
  for (const byte of buf) if (byte === 0x0a) lines += 1;
  return buf[buf.length - 1] === 0x0a ? lines : lines + 1;
}

function declaredActions(file: string): number {
  const text = readFileSync(file, 'utf8');
  const className = /class\s+(\w+)/.exec(text)?.[1];
  const methods = [
    ...text.matchAll(
      /^\s*public\s+(?:async\s+)?(?:virtual\s+|override\s+)?[\w<>\[\],?\s]+?\s+(\w+)\s*\(/gm,
    ),
  ].map((match) => match[1]);
  return methods.filter((name) => name !== className).length;
}

/**
 * Vòng 25 slice S1 — khóa số liệu kiểm kê Web MVC của web-base-web
 * trên nền 6bd1c3c86: project Newtouch.HIS.Base.Web (net6.0, cổng
 * 5238) có 138 tệp, 21 tệp controller, 84 action khai báo trực tiếp
 * (131 action định tuyến được gồm kế thừa), 52 tệp view, 53 tệp
 * wwwroot, 0 job/schedule; API giữ lại là HOSP.API, Infrastructure,
 * Infrastructure.Tests và HIS.BaseAPI. Slice này không xóa Web MVC;
 * khi xóa thật phải cập nhật guard này trong cùng commit.
 */
describe('vòng 25 slice S1 kiểm kê Web MVC web-base-web', () => {
  it('Web MVC còn nguyên 138 tệp với đúng phân bổ thư mục', () => {
    expect(existsSync(webRoot)).toBe(true);
    const files = walk(webRoot);
    expect(files).toHaveLength(138);
    const byTop = new Map<string, number>();
    for (const file of files) {
      const rel = file.slice(webRoot.length + 1);
      const top = rel.includes('/') ? rel.split('/')[0] : '(root)';
      byTop.set(top, (byTop.get(top) ?? 0) + 1);
    }
    expect(Object.fromEntries(byTop)).toEqual({
      '(root)': 3,
      Configs: 1,
      Controllers: 21,
      Helpers: 2,
      Models: 1,
      Shims: 5,
      Views: 52,
      wwwroot: 53,
    });
    const byExt = new Map<string, number>();
    for (const file of files) {
      const ext = extname(file) || '(none)';
      byExt.set(ext, (byExt.get(ext) ?? 0) + 1);
    }
    expect(byExt.get('.cshtml')).toBe(51);
    expect(byExt.get('.cs')).toBe(30);
    expect(byExt.get('.png')).toBe(26);
    expect(byExt.get('.jpg')).toBe(14);
    expect(byExt.get('(none)')).toBe(1);
  });

  it('số dòng từng thư mục khớp tài liệu kiểm kê', () => {
    const sum = (sub: string) =>
      walk(join(webRoot, sub)).reduce((acc, file) => acc + countLines(file), 0);
    expect(sum('Controllers')).toBe(1807);
    expect(sum('Views')).toBe(5619);
    expect(sum('wwwroot')).toBe(5333);
    expect(sum('Shims')).toBe(554);
    expect(sum('Helpers')).toBe(155);
    expect(sum('Models')).toBe(110);
    expect(sum('Configs')).toBe(61);
  });

  it('21 tệp controller khai báo đúng 84 action trực tiếp', () => {
    const controllers = walk(join(webRoot, 'Controllers')).filter((file) =>
      file.endsWith('.cs'),
    );
    expect(controllers).toHaveLength(21);
    const total = controllers.reduce(
      (acc, file) => acc + declaredActions(file),
      0,
    );
    expect(total).toBe(84);
    expect(doc).toContain('**131**');
    expect(doc).toContain('108/112');
  });

  it('không có job hay schedule nào trong Web MVC và API giữ lại', () => {
    const patterns = [
      /BackgroundService/,
      /IHostedService/,
      /AddHostedService/,
      /Quartz/,
      /Hangfire/,
    ];
    for (const scope of [
      webRoot,
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure'),
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API'),
    ]) {
      for (const file of walk(scope)) {
        if (!/\.(cs|json|config|csproj)$/.test(file)) continue;
        const text = readFileSync(file, 'utf8');
        for (const pattern of patterns) {
          expect(text, `${file} khớp ${pattern}`).not.toMatch(pattern);
        }
      }
    }
  });

  it('tham chiếu project, solution và compose đúng như kiểm kê', () => {
    const csproj = readFileSync(
      join(webRoot, 'Newtouch.HIS.Base.Web.csproj'),
      'utf8',
    );
    expect(csproj).toContain('<TargetFramework>net6.0</TargetFramework>');
    expect(csproj.match(/<ProjectReference/g)).toHaveLength(1);
    expect(csproj).toContain('Newtouch.HIS.Base.Infrastructure.csproj');
    expect(csproj.match(/<PackageReference/g)).toHaveLength(10);
    expect(csproj.match(/<Reference Include/g)).toHaveLength(11);

    const program = readFileSync(join(webRoot, 'Program.cs'), 'utf8');
    expect(program).toContain('http://127.0.0.1:5238');

    const sln = readFileSync(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.sln'),
      'utf8',
    );
    expect(sln.match(/^Project\(/gm)).toHaveLength(2);
    expect(sln).not.toContain('Newtouch.HIS.Base.Web');
    expect(sln).toContain('Newtouch.HIS.Base.HOSP.API');
    expect(sln).toContain('Newtouch.HIS.Base.Infrastructure');

    const compose = readFileSync(join(repoRoot, 'docker-compose.yml'), 'utf8');
    expect(compose).not.toContain('Newtouch.HIS.Base.Web.csproj');
    expect(compose).not.toContain('"5238:5238"');
  });

  it('API và thư viện giữ lại còn nguyên số tệp đã kiểm kê', () => {
    const keep: Array<[string, number, number]> = [
      ['Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API', 39, 19],
      ['Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure', 350, 0], // vòng 36 S1: +1 tệp so kiểm kê vòng 25
      ['Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure.Tests', 2, 0],
      ['Newtouch.HIS.SSO/HIS.BaseAPI', 17, 6],
    ];
    for (const [rel, fileCount, controllerCount] of keep) {
      const files = walk(join(repoRoot, rel));
      expect(files, rel).toHaveLength(fileCount);
      const controllers = files.filter(
        (file) => file.includes('/Controllers/') && file.endsWith('.cs'),
      );
      expect(controllers, rel).toHaveLength(controllerCount);
    }
    const hospApiCsproj = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj',
      ),
      'utf8',
    );
    expect(hospApiCsproj).toContain('<TargetFramework>net8.0</TargetFramework>');
    expect(hospApiCsproj).toContain('Newtouch.HIS.Base.Infrastructure.csproj');
    expect(hospApiCsproj).not.toContain('Newtouch.HIS.Base.Web');
  });

  it('tài liệu ghi đủ workflow, số liệu then chốt và không có CJK', () => {
    for (const heading of [
      '## 1. Planning (kế hoạch)',
      '## 2. Review (rà soát kế hoạch)',
      '## 3. Development (thực hiện kiểm kê)',
      '## 4. Testing (kiểm thử)',
      '## 5. Review (rà soát sau thực hiện) — kế hoạch xóa an toàn',
      '## 6. Publishing (xuất bản)',
    ]) {
      expect(doc).toContain(heading);
    }
    for (const figure of ['138 tệp', '13935 dòng', '84 action', '52 tệp', '53 tệp']) {
      expect(doc).toContain(figure);
    }
    expect(doc).toContain('KHÔNG xóa Web MVC');
    expect(doc).not.toMatch(/[㐀-鿿]/);
  });
});
