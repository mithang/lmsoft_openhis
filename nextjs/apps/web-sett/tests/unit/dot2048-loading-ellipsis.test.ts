import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2048: text LoadingState/nút busy dùng '…' (U+2026) nhất quán, không '...'.
// Phạm vi quét: src/app của apps + packages (bỏ tests). Placeholder/spread/status <p> ngoài phạm vi.
const nextjsRoot = join(process.cwd(), '..', '..');

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'tests' || entry.name === '__tests__') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.includes('.test.')) out.push(full);
  }
  return out;
}

describe('dot-2048 loading ellipsis sweep', () => {
  const files = [...sourceFiles(join(nextjsRoot, 'apps')), ...sourceFiles(join(nextjsRoot, 'packages'))];

  it('không còn LoadingState label/default dùng ...', () => {
    const offenders = files.filter((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .some((line) => line.includes('LoadingState') && line.includes('...')),
    );
    expect(offenders).toEqual([]);
  });

  it("không còn text nút/loading dạng 'Đang ...' với ba chấm", () => {
    const offenders = files.filter((f) => /'Đang[^']*\.\.\.'/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('mẫu chuẩn dùng … ở AppButton/LoadingState dùng chung', () => {
    expect(readFileSync(join(nextjsRoot, 'packages/ui-web/src/AppButton.tsx'), 'utf8')).toContain("'Đang xử lý…'");
    expect(readFileSync(join(nextjsRoot, 'packages/ui-web/src/AppStates.tsx'), 'utf8')).toContain("'Đang tải…'");
    expect(readFileSync(join(process.cwd(), 'src/app/login/page.tsx'), 'utf8')).toContain('Đang tải trang đăng nhập…');
  });
});
