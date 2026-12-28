import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2526 review76 slice (X-33): static wwwroot gốc của
 * Newtouch.HIS.Base.HOSP.Web có đúng 37 file. Matrix
 * docs/static-assets-matrix.md phải liệt kê từng file (đường dẫn tương
 * đối trong wwwroot) kèm phân loại: tương đương Next / không còn dùng
 * ở gốc / chỉ trang About vendor / ActiveX BHYT ngoài. Không copy logo
 * hay seal vendor sang Next, không bịa logo bệnh viện thật.
 *
 * Khóa phía Next: mọi tham chiếu asset tĩnh trong src (đường dẫn tuyệt
 * đối .png/.jpg/.gif/.ico/.svg/.css/.js hoặc url(...) trong CSS) phải
 * tồn tại thật dưới public/ hoặc src/app — 0 ảnh vỡ tĩnh. Ngoại lệ duy
 * nhất đã biết: '/favicon.ico' chỉ xuất hiện trong matcher/loại trừ
 * middleware mà chưa có file (residual ghi trong matrix, chờ logo thật
 * do bệnh viện/user quyết); nếu sau này thêm file favicon hoặc thêm
 * asset vỡ mới, test này FAIL có chủ đích để cập nhật matrix cùng lúc.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const wwwroot = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
  'wwwroot',
);
const matrixPath = join(appRoot, 'docs', 'static-assets-matrix.md');

const EXPECTED_37 = [
  'Content/css/login.css',
  'Content/img/002.png',
  'Content/img/LOGO_login.png',
  'Content/img/NewTouch.png',
  'Content/img/ajax-loader.gif',
  'Content/img/alipay.jpg',
  'Content/img/bj-01.jpg',
  'Content/img/button_pm_close.png',
  'Content/img/cy-reward-title-bg.jpg',
  'Content/img/loading.gif',
  'Content/img/login-icon.png',
  'Content/img/login-submit.png',
  'Content/img/login_failed.png',
  'Content/img/logo.png',
  'Content/img/logo1.png',
  'Content/img/man.png',
  'Content/img/radio1.jpg',
  'Content/img/radio2.jpg',
  'Content/img/wechat.jpg',
  'Content/img/yaoshi.png',
  'Content/js/StockTicker.js',
  'Content/js/catalogl.js',
  'Content/js/framework-clientdata.js',
  'Content/js/guianyibao.common.js',
  'Content/js/guianyibaoBase.common.js',
  'Content/js/index.js',
  'Content/js/indextab.js',
  'Content/js/jquery-1.6.4.min.js',
  'Content/js/jquery.signalR-2.4.3.js',
  'Content/js/jquery.signalR-2.4.3.min.js',
  'Content/js/medicine.js',
  'Content/js/newtouch-clientdata.js',
  'css/redesign-portal.css',
  'css/redesign-tokens.css',
  'js/base-vi.js',
  'js/jqgrid/grid.locale-vi.js',
  'js/redesign-grid.js',
];

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

describe('dot-2526 X-33 static wwwroot 37 file -> matrix', () => {
  it('wwwroot gốc đúng 37 file khớp danh sách khóa', () => {
    const actual = walk(wwwroot)
      .map((f) => relative(wwwroot, f).split('\\').join('/'))
      .sort();
    expect(actual).toEqual([...EXPECTED_37].sort());
  });

  it('matrix liệt kê từng file trong 37 file + phân loại + residual', () => {
    expect(existsSync(matrixPath)).toBe(true);
    const matrix = readFileSync(matrixPath, 'utf8');
    for (const rel of EXPECTED_37) {
      expect(matrix, `matrix thiếu ${rel}`).toContain(rel);
    }
    expect(matrix).toContain('37 file');
    expect(matrix).toContain('không bịa');
    // Tham chiếu chết ngay ở gốc (file không tồn tại trong wwwroot).
    for (const dead of ['icon.png', 'btn-type2.png', 'w1.jpg', 'logo-03.png']) {
      expect(matrix, `matrix thiếu tham chiếu chết ${dead}`).toContain(dead);
    }
    expect(matrix).toContain('favicon.ico');
    expect(matrix.toLowerCase()).toContain('residual');
  });

  it('không copy asset vendor nào sang public/ hay src/app', () => {
    const basenames = new Set(EXPECTED_37.map((p) => p.split('/').pop()));
    for (const dir of [join(appRoot, 'public'), join(appRoot, 'src', 'app')]) {
      if (!existsSync(dir)) continue;
      for (const file of walk(dir)) {
        const name = file.split('/').pop() ?? '';
        expect(basenames.has(name), `asset vendor bị copy: ${file}`).toBe(false);
      }
    }
  });

  it('mọi asset tĩnh Next tham chiếu đều tồn tại (0 ảnh vỡ), trừ favicon residual', () => {
    const srcFiles = walk(join(appRoot, 'src')).filter((f) =>
      /\.(ts|tsx|css)$/.test(f),
    );
    const refs = new Set<string>();
    for (const file of srcFiles) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(
        /['"`](\/[^'"`\s]+\.(?:png|jpe?g|gif|ico|svg|webp|css|js))['"`]/g,
      )) {
        refs.add(m[1]);
      }
      for (const m of text.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
        const url = m[1].trim();
        if (!/^(https?:|data:)/.test(url)) refs.add(url);
      }
    }
    const missing = [...refs].filter((ref) => {
      const clean = ref.replace(/^\//, '');
      return (
        !existsSync(join(appRoot, 'public', clean)) &&
        !existsSync(join(appRoot, 'src', 'app', clean))
      );
    });
    // Residual duy nhất đã ghi matrix: chưa có favicon thật, không bịa logo.
    expect(missing.sort()).toEqual(['/favicon.ico']);
  });
});
