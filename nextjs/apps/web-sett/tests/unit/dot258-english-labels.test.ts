import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const APPS = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
const BANNED = [
  'placeholder="Nhập tên nhân viên hoặc Account"',
  "header: 'Account'",
  'Không tìm thấy người dùng có Account',
  '<Field label="Account"',
  'Tìm theo tài khoản (Account)',
  "header: 'Pinyin'",
  "header: 'Module'",
  "header: 'Target'",
  "header: 'Endpoint'",
  'Bác sĩ (Doctor)',
  'aria-label="Dashboard vận hành',
  "source: 'Dashboard vận hành",
  "submitLabel: 'Upload DRG'",
  "label: 'Database'",
  "label: 'RoleId'",
  '>Index</th>',
  'placeholder="deliveryNo"',
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('dot-258 nhãn tiếng Anh giao diện', () => {
  it('11 cổng không còn nhãn Anh đã sửa (trừ Shell.tsx parent giữ)', () => {
    for (const app of APPS) {
      const files = walk(join(process.cwd(), '..', app, 'src')).filter(
        (p) => /\.(ts|tsx)$/.test(p) && !p.endsWith('Shell.tsx'),
      );
      for (const file of files) {
        const src = readFileSync(file, 'utf8');
        for (const banned of BANNED) {
          expect(src, `${app} ${file} còn ${banned}`).not.toContain(banned);
        }
      }
    }
  });

  it('nhãn tiếng Việt thay thế hiện diện', () => {
    const sett = readFileSync(join(process.cwd(), 'src/app/drg/page.tsx'), 'utf8');
    expect(sett).toContain("submitLabel: 'Tải lên DRG'");
    const sso = readFileSync(
      join(process.cwd(), '..', 'web-sso/src/app/workspace/WorkspaceClient.tsx'),
      'utf8',
    );
    expect(sso).toContain('>Bác sĩ</option>');
  });
});
