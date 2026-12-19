import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const appsDir = join(process.cwd(), '..');
const banned = [
  'như demo gốc',
  '(demo có thể trống thật)',
  'demo trống thì hiện',
  'chưa triển khai SDK',
  'Chờ SDK/cổng ví',
  'dự báo census',
  'demo 1 ca từ 2024',
  'thẻ demo kh=',
  'vì demo không có ca mới',
  '(engine thanh toán,',
  'src/lib/in-hos-summary.ts',
  'không toast.',
  'nghiệp vụ + UI)',
  '4 y lệnh demo',
  'như controller gốc',
  'khóa/backup',
  'render trên trình duyệt',
  'GHI FILE CSV',
  'Engine chỉ trả',
  'của engine hiển thị',
  'gửi cho engine',
  "'Địa chỉ host'",
  '60 class controller',
  '(17 controller:',
  'bằng engine chs_drg_11',
  'do engine trả',
  'Thông điệp của engine',
  'comment controller, không phải hồ sơ thật',
];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !name.includes('.test.') && name !== 'Shell.tsx') out.push(p);
  }
  return out;
}

describe('dot-450 nhãn Anh/kỹ thuật', () => {
  it('chuỗi hiển thị 11 cổng không còn thuật ngữ đã sửa (comment/Shell trừ riêng)', () => {
    const hits: string[] = [];
    for (const app of readdirSync(appsDir).filter((a) => a.startsWith('web-'))) {
      for (const file of walk(join(appsDir, app, 'src'))) {
        const lines = readFileSync(file, 'utf8').split('\n');
        lines.forEach((line, i) => {
          const s = line.trim();
          if (s.startsWith('*') || s.startsWith('//') || s.startsWith('/*')) return;
          for (const b of banned) if (line.includes(b)) hits.push(`${app} ${file}:${i + 1} ${b}`);
        });
      }
    }
    expect(hits).toEqual([]);
  });

  it('nhãn tiếng Việt mới có mặt ở mẫu đại diện', () => {
    const read = (p: string) => readFileSync(join(appsDir, p), 'utf8');
    expect(read('web-sett/src/app/phieu-dieu-tri/page.tsx')).toContain('dữ liệu mẫu trống thì hiện trống thật');
    expect(read('web-mrqc/src/components/DrgGroupForm.tsx')).toContain('Bộ máy phân nhóm chỉ trả MÃ nhóm');
    expect(read('web-base-web/src/app/ung-dung/page.tsx')).toContain("'Địa chỉ máy chủ'");
    expect(read('web-cis/src/app/don-thuoc/page.tsx')).toContain('cảnh báo cố định trên trang');
  });
});
