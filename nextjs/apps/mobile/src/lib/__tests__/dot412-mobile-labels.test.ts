/**
 * dot-412 khóa nhãn hiển thị mobile: không hiện mã trạng thái/mã chặn thô
 * (SHELL/BLOCKED-MOBILE-TOKEN), tên dịch vụ gốc (Sett.API/BaseAPI), địa chỉ
 * nội bộ hay thuật ngữ "điểm cuối API/API gốc" trên màn hình người dùng.
 */
import { BLOCK_KIND_SHORT_LABEL } from '../blocked';
import { FEATURE_MODULES, MODULE_STATUS_LABEL } from '../modules';

declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
  readdirSync: (path: string, options: { recursive: boolean }) => string[];
  existsSync: (path: string) => boolean;
};
declare const __dirname: string;

const fs = require('fs');

function shownFiles(): string[] {
  const root = `${__dirname}/../../..`;
  const files: string[] = [];
  for (const dir of ['app', 'src/features', 'src/components']) {
    for (const name of fs.readdirSync(`${root}/${dir}`, { recursive: true })) {
      if (/\.(ts|tsx)$/.test(name) && !name.includes('__tests__')) files.push(`${root}/${dir}/${name}`);
    }
  }
  files.push(`${root}/src/lib/blocked.ts`, `${root}/src/lib/modules.ts`);
  return files;
}

describe('dot-412 nhãn mobile tiếng Việt', () => {
  it('mã trạng thái/mã chặn có nhãn tiếng Việt ngắn', () => {
    expect(MODULE_STATUS_LABEL.SHELL).toBe('Chưa dùng được');
    expect(BLOCK_KIND_SHORT_LABEL['BLOCKED-MOBILE-TOKEN']).toBe('Chưa có mã truy cập di động');
    for (const m of FEATURE_MODULES) {
      expect(MODULE_STATUS_LABEL[m.status]).not.toMatch(/SHELL|DONE|BLOCKED/);
      expect(BLOCK_KIND_SHORT_LABEL[m.blockedKind]).not.toMatch(/BLOCKED|HARD-BAN/);
    }
  });

  it('màn hình không hiện mã thô/tên dịch vụ/địa chỉ nội bộ', () => {
    const shown = shownFiles()
      .map((f) => fs.readFileSync(f, 'utf8'))
      .join('\n')
      .split('\n')
      .filter((line) => !/^\s*(\*|\/\/)/.test(line))
      .join('\n');
    expect(shown).not.toContain('{m.status} — {m.blockedKind}');
    expect(shown).not.toContain('Chưa làm được — {mod.blockedKind}');
    expect(shown).not.toMatch(/dữ liệu thật (từ|qua) (Sett\.API|BaseAPI)/);
    expect(shown).not.toContain('127.0.0.1');
    expect(shown).not.toMatch(/điểm cuối API|API gốc|Chưa có API|mã truy cập API/);
  });
});
