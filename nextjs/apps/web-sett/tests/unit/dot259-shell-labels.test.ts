import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const APPS = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
const BANNED_LABELS = [
  "label: 'Dashboard vận hành'",
  'label: "Khám bệnh (Encounter)"',
  "label: 'Module hệ thống'",
  "label: 'Map mã lỗi'",
  "label: 'Sys_Items — từ điển dùng chung'",
  "label: 'Mẫu bệnh án (HARD-BAN)'",
];

describe('dot-259 nhãn Anh Shell', () => {
  it('11 cổng không hiển thị note kỹ thuật cạnh nhãn nav', () => {
    for (const app of APPS) {
      const src = readFileSync(
        join(process.cwd(), '..', app, 'src/components/Shell.tsx'),
        'utf8',
      );
      expect(src, `${app} còn render item.note`).not.toContain('· {item.note}');
      for (const banned of BANNED_LABELS) {
        expect(src, `${app} còn ${banned}`).not.toContain(banned);
      }
    }
  });

  it('nhãn tiếng Việt thay thế hiện diện, href giữ nguyên', () => {
    const sett = readFileSync(join(process.cwd(), 'src/components/Shell.tsx'), 'utf8');
    expect(sett).toContain("{ href: '/dashboard-van-hanh', label: 'Bảng điều khiển vận hành'");
    const cis = readFileSync(
      join(process.cwd(), '..', 'web-cis/src/components/Shell.tsx'),
      'utf8',
    );
    expect(cis).toContain('{ href: "/kham-benh", label: "Khám bệnh"');
  });
});
