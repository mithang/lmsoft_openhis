import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');

describe('dot-292 nhãn Shell còn lại', () => {
  it('Shell 11 cổng không còn chuỗi kỹ thuật hiển thị', () => {
    const banned = ['zt=1', '#62', 'HospAdmin', '.NET gốc', 'menu tĩnh', 'Menu thật', 'bản demo'];
    for (const app of readdirSync(apps).filter((a) => a.startsWith('web-'))) {
      const shell = join(apps, app, 'src/components/Shell.tsx');
      let s: string;
      try {
        s = readFileSync(shell, 'utf8');
      } catch {
        continue;
      }
      // Bỏ comment và note mapping (không render) trước khi quét chuỗi hiển thị.
      const shown = s
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '')
        .replace(/note: '[^']*'/g, '')
        .replace(/note: "[^"]*"/g, '');
      for (const b of banned) expect(shown, `${app}: ${b}`).not.toContain(b);
    }
  });

  it('MRMS/MRQC ghi chú menu tiếng Việt, Base Web subtitle gọn', () => {
    for (const app of ['web-mrms', 'web-mrqc']) {
      const s = readFileSync(join(apps, app, 'src/components/Shell.tsx'), 'utf8');
      expect(s).toContain('mô-đun đang dùng');
      expect(s).toContain('quản trị viên bệnh viện');
      expect(s).not.toContain('Đường dẫn .NET gốc');
    }
    const base = readFileSync(join(apps, 'web-base-web/src/components/Shell.tsx'), 'utf8');
    expect(base).toContain('Chức năng bổ sung');
    expect(base).not.toContain("group: 'Ngoài menu tĩnh");
  });
});
