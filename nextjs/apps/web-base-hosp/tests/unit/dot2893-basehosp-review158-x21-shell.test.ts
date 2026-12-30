import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2893 (review158 slice3b, X-21 Shell — respawn của dot-2889):
 * đóng residual Shell aside region đã ghi "parent" từ dot-2556:
 * aside/main có aria-label phân biệt với nav "Điều hướng chính
 * Base HOSP" của DynamicMenuNav, skip-link có outline
 * focus-visible rõ (WCAG 2.2 AA 2.4.7/2.4.11, mẫu GOV.UK skip
 * link). Docs ghi evidence registry 138/138 lượt (70/138
 * PASS-evidence r154 + 68/138 evidence r157 sweep — không
 * phải PASS toàn bộ theo checklist form/bàn phím) + tiêu chí kiểm
 * screen-reader thật cho web-checker; slice này không login/
 * build/live nên không tự promote X-21.
 */
const root = join(__dirname, '..', '..');
const shell = readFileSync(join(root, 'src/components/Shell.tsx'), 'utf8');
const nav = readFileSync(
  join(root, 'src/components/DynamicMenuNav.tsx'),
  'utf8',
);
const x21 = readFileSync(join(root, 'docs/x21-live-coverage.md'), 'utf8');
const a11y = readFileSync(join(root, 'docs/a11y-responsive-matrix.md'), 'utf8');

function section(doc: string, heading: string): string {
  const start = doc.indexOf(heading);
  expect(start, `thiếu mục ${heading}`).toBeGreaterThan(-1);
  const end = doc.indexOf('\n## ', start + heading.length);
  return doc
    .slice(start, end === -1 ? undefined : end)
    .replace(/\s+/g, ' ');
}

describe('dot-2893 X-21 Shell landmark phân biệt nav', () => {
  it('menu ngang có aria-label riêng, không còn aside sidebar (mẫu 3)', () => {
    expect(nav).toContain('aria-label="Điều hướng chính Base HOSP"');
    expect(shell).not.toContain('<aside');
    expect(shell).toContain('<header className="bh-topbar');
    expect(shell).not.toContain('aria-label="Điều hướng chính Base HOSP"');
  });

  it('main giữ id đích skip-link + tabIndex -1 và có aria-label riêng', () => {
    expect(shell).toMatch(
      /<main\s+id="base-hosp-main-content"\s+tabIndex=\{-1\}\s+aria-label="Nội dung chính Base HOSP"/,
    );
  });

  it('skip-link tới main, ẩn tới khi focus và outline focus-visible rõ', () => {
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toContain('sr-only focus:not-sr-only');
    for (const cls of [
      'focus-visible:outline',
      'focus-visible:outline-2',
      'focus-visible:outline-offset-2',
      'focus-visible:outline-[#212b32]',
    ]) {
      expect(shell, `skip-link thiếu ${cls}`).toContain(cls);
    }
  });
});

describe('dot-2893 X-21 evidence 138/138 + tiêu chí screen-reader', () => {
  it('registry vẫn 69 route: 35 PASS-evidence + 34 chờ = 138 ô', () => {
    const rows = x21
      .slice(x21.indexOf('## Registry 69 route'))
      .split('\n')
      .filter((l) => l.startsWith('| /'))
      .map((l) => l.split('|').map((c) => c.trim()));
    expect(rows).toHaveLength(69);
    expect(
      rows.filter(
        (r) => r[5].includes('PASS r154') && r[6].includes('PASS r154'),
      ),
    ).toHaveLength(35);
    expect(
      rows.filter(
        (r) =>
          r[5].includes('chờ web-checker') && r[6].includes('chờ web-checker'),
      ),
    ).toHaveLength(34);
  });

  it('mục dot-2893 ghi evidence 138/138 lượt r154+r157, không bịa PASS toàn bộ', () => {
    const s = section(x21, '## Cập nhật dot-2893');
    for (const term of [
      '138/138 lượt có evidence',
      '70/138 PASS-evidence r154',
      '68/138 evidence r157',
      '66 lượt PASS http 200',
      'WTPO5TvasoCu3ZiJiMopK',
      'không phải PASS toàn bộ 138 lượt',
      'Thanh bên quản trị Base HOSP',
      'Nội dung chính Base HOSP',
      'Điều hướng chính Base HOSP',
      'X-21 giữ PARTIAL',
      'không tự promote',
    ]) {
      expect(s, `x21 dot-2893 thiếu ${term}`).toContain(term);
    }
  });

  it('tiêu chí screen-reader thật đủ landmark/heading/form/bảng/dialog + PASS/FAIL/BLOCKED', () => {
    const s = section(x21, '## Cập nhật dot-2893');
    for (const term of [
      'screen-reader thật',
      'NVDA',
      'VoiceOver',
      'danh sách landmark',
      'skip-link',
      'aria-current="page"',
      'thứ tự heading',
      'aria-live',
      'aria-invalid',
      'aria-describedby',
      'caption',
      'scope',
      'trả focus',
      'PASS/FAIL/BLOCKED',
      '0 POST ghi DB',
    ]) {
      expect(s, `tiêu chí screen-reader thiếu ${term}`).toContain(term);
    }
  });

  it('a11y matrix có mục dot-2893 + residual live/screen-reader', () => {
    const s = a11y.slice(a11y.indexOf('dot-2893')).replace(/\s+/g, ' ');
    expect(a11y).toContain('dot-2893');
    for (const term of [
      'Thanh bên quản trị Base HOSP',
      'Nội dung chính Base HOSP',
      'focus-visible:outline',
      '68/138',
      'screen-reader thật chưa chạy',
      'X-21 giữ PARTIAL',
    ]) {
      expect(s, `a11y dot-2893 thiếu ${term}`).toContain(term);
    }
  });
});
