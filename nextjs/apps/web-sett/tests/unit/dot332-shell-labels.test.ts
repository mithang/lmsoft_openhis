import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const portals = [
  'web-sso',
  'web-sett',
  'web-cis',
  'web-pds',
  'web-herp',
  'web-emr',
  'web-mrms',
  'web-or',
  'web-mrqc',
  'web-base-hosp',
  'web-base-web',
];

function displayedShellStrings(source: string): string[] {
  const values: string[] = [];
  for (const match of source.matchAll(/(?:label|group):\s*'([^']*)'|(?:label|group):\s*"([^"]*)"/g)) {
    values.push(match[1] ?? match[2]);
  }
  for (const match of source.matchAll(/>\s*([^<{]{2,80}?)\s*</g)) {
    values.push(match[1].trim());
  }
  return values;
}

describe('dot-332 nhãn Shell 11 cổng', () => {
  it('không còn thuật ngữ kỹ thuật trong nhãn/nhóm/chữ hiển thị của Shell', () => {
    const forbidden =
      /vendor|BFF|JWT|token|endpoint|Next\.js|\.NET|demo|\(API\)|portal|module|dashboard|upload|Highcharts|Echarts|\(thật\)|dot-\d|#\d+/i;
    for (const portal of portals) {
      const shell = readFileSync(join(apps, portal, 'src/components/Shell.tsx'), 'utf8');
      const hits = displayedShellStrings(shell).filter((value) => forbidden.test(value));
      expect(hits, portal).toEqual([]);
    }
  });

  it('nhãn Sett và Base HOSP đã Việt hóa, href giữ nguyên', () => {
    const sett = readFileSync(join(apps, 'web-sett/src/components/Shell.tsx'), 'utf8');
    expect(sett).toContain("{ href: '/vi-du', label: 'Trang ví dụ nhà cung cấp'");
    expect(sett).toContain("{ href: '/bieu-do', label: 'Biểu đồ lượt khám'");
    const base = readFileSync(join(apps, 'web-base-hosp/src/components/Shell.tsx'), 'utf8');
    expect(base).toContain("{ href: '/he-thong/dang-ky-truy-cap', label: 'Đăng ký truy cập'");
    expect(base).toContain("{ href: '/du-lieu-co-ban/danh-muc-thuoc', label: 'Danh mục thuốc'");
  });
});
