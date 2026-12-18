import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const appsDir = join(process.cwd(), '..');
const banned = [
  'Body không phải JSON',
  'body không phải JSON',
  'Body JSON không hợp lệ',
  'body phải là object',
  '(IsSync=false',
  'Điều dưỡng (Nurse)',
  '(Release of Information)',
  '(copy client-side)',
  'thiếu Id ',
  'Id ứng dụng và',
  '"label": "Id ',
  'theo Id ',
  'đồng bộ offline',
  'view ví dụ',
  'qua form ghi',
  'form đổi mật khẩu',
  'cần token Sett.API',
  'bị service lọc',
  'PatientLisReport trả',
  'Views/Home/Default',
  'iframe report server chưa',
  'file mẫu DCWriter',
  'chỉ có metadata',
  'mẫu in report server',
  '(từ điển + top org)',
  'từ Home/About của bản gốc',
  'máy chủ đọc /api/sett/',
  'Đúng field gốc của PatientLisReport',
];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !name.includes('.test.') && name !== 'Shell.tsx') out.push(p);
  }
  return out;
}

describe('dot-421 nhãn Anh/kỹ thuật', () => {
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
    expect(read('web-sso/src/app/workspace/WorkspaceClient.tsx')).toContain('>Điều dưỡng</option>');
    expect(read('web-mrms/src/app/bao-cao/lich-su-benh-nhan/page.tsx')).toContain('"label": "Mã hồ sơ"');
    expect(read('web-sett/src/app/offline/page.tsx')).toContain('không đồng bộ khi mất mạng');
    expect(read('web-cis/src/app/di-ung/page.tsx')).toContain('qua biểu mẫu ghi');
  });
});
