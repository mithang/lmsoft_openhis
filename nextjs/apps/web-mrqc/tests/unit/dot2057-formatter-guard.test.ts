import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2057 (verify53): fmt/text hiển thị MRQC hết JSON object/Có-Không
// sai nhãn/Infinity — thống nhất '—' như formatCellValue dùng chung.
describe('dot-2057 formatter guard MRQC', () => {
  it('10 fmt/text không còn JSON.stringify(v), có guard bool/object/Infinity', () => {
    for (const f of [
      'src/app/nguoi-dung/UsersClient.tsx',
      'src/app/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/components/PatientSearch.tsx',
      'src/components/SsoAdminGrids.tsx',
      'src/components/StaffByDuty.tsx',
      'src/components/BllxTree.tsx',
      'src/components/ChamDiemClient.tsx',
      'src/components/DonXinClient.tsx',
      'src/components/HangMucClient.tsx',
      'src/components/TinNhanClient.tsx',
    ]) {
      const s = read(f);
      expect(s, f).not.toContain('JSON.stringify(v)');
      expect(s, f).toContain("typeof v === 'boolean' || typeof v === 'object') return '—'");
      expect(s, f).toContain('!Number.isFinite(v)');
      expect(s, f).toContain('(Infinity|NaN)');
    }
  });
});
