import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ztLabel } from '@/lib/menu-admin';
import { noticeStuLabel } from '@/lib/sso-admin-shared';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/** Bỏ comment để quét literal nhãn trong code thật, không tính chữ trong chú thích. */
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

function srcFiles(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return srcFiles(rel);
    return /\.(ts|tsx)$/.test(e.name) ? [rel] : [];
  });
}

/**
 * dot-1388 — thống nhất nhãn zt toàn web-sso (residual verify dot-1380).
 * Gốc .NET SSO: checkbox "có hiệu lực" ở SysModule/Form + SysRole/Form,
 * lưới toggle-on khi zt="1" (SysModule/Index, SysRole/Index) — cùng
 * semantics hiệu lực ở menu/vai trò/người dùng/ứng dụng (GetRegAppList
 * lọc zt=1 ở server). Trước dot-1388: lưới menu + người dùng qua ztLabel
 * hiện "Đang dùng", còn RoleClient (lưới + checkbox), MenuWriteClient
 * (checkbox) và AppsClient hard-code "Đang hoạt động"; RoleClient còn
 * suy mọi zt≠"1" (kể cả null/lạ) thành "Ngừng". Nay một helper ztLabel:
 * "1"→"Đang hoạt động", "0"→"Ngừng", rỗng→"—", lạ→"Không rõ (mã)".
 * Semantics KHÁC giữ nguyên: noticeStu (thông báo), locked (khóa tài
 * khoản), trạng thái kết nối — không ép vào ztLabel.
 */
describe('dot-1388 ztLabel — một nhãn duy nhất cho zt=1/0', () => {
  it('1 → Đang hoạt động, 0 → Ngừng, rỗng → —, lạ giữ mã (không suy Ngừng)', () => {
    expect(ztLabel('1')).toBe('Đang hoạt động');
    expect(ztLabel('0')).toBe('Ngừng');
    expect(ztLabel(null)).toBe('—');
    expect(ztLabel(undefined)).toBe('—');
    expect(ztLabel('')).toBe('—');
    expect(ztLabel('2')).toBe('Không rõ (2)');
    expect(ztLabel('true')).toBe('Không rõ (true)');
  });

  it('mọi bề mặt zt qua ztLabel: lưới menu/user/role/apps + checkbox menu/role', () => {
    const surfaces: Array<[string, string]> = [
      ['src/app/quan-tri/menu/MenuAdminClient.tsx', 'ztLabel(r.zt)'],
      ['src/app/quan-tri/nguoi-dung/SysUserClient.tsx', 'ztLabel(r.zt)'],
      ['src/app/quan-tri/vai-tro/RoleClient.tsx', 'ztLabel(r.zt)'],
      ['src/app/quan-tri/vai-tro/RoleClient.tsx', "{ztLabel('1')}"],
      ['src/app/quan-tri/menu/MenuWriteClient.tsx', "{ztLabel('1')}"],
      // Apps: server lọc zt=1, endpoint không trả zt → nhãn của zt=1 qua helper.
      ['src/app/quan-tri/ung-dung/AppsClient.tsx', "render: () => ztLabel('1')"],
      ['src/app/quan-tri/ung-dung/AppsClient.tsx', "{ztLabel('1')} (chỉ liệt kê"],
    ];
    for (const [file, needle] of surfaces) {
      expect(read(file), `${file} phải chứa ${needle}`).toContain(needle);
    }
  });

  it('không còn hard-code nhãn zt ngoài helper; "Đang dùng" biến mất khỏi code', () => {
    for (const file of srcFiles('src')) {
      const code = stripComments(read(file));
      expect(code, `${file} còn "Đang dùng"`).not.toContain('Đang dùng');
      if (file !== 'src/lib/menu-admin.ts') {
        expect(code, `${file} hard-code "Đang hoạt động"`).not.toContain('Đang hoạt động');
        expect(code, `${file} hard-code "Ngừng"`).not.toContain("'Ngừng'");
      }
    }
    // Helper là nơi duy nhất định nghĩa cặp nhãn.
    const helper = stripComments(read('src/lib/menu-admin.ts'));
    expect(helper.match(/'Đang hoạt động'/g)).toHaveLength(1);
    expect(helper.match(/'Ngừng'/g)).toHaveLength(1);
  });

  it('RoleClient không còn ternary zt inline suy null/lạ thành Ngừng', () => {
    const role = read('src/app/quan-tri/vai-tro/RoleClient.tsx');
    expect(role).not.toContain("r.zt === '1' ?");
  });

  it('payload zt không đổi: form vẫn gửi true/false, đọc form vẫn so "1"', () => {
    const role = read('src/app/quan-tri/vai-tro/RoleClient.tsx');
    const menuWrite = read('src/app/quan-tri/menu/MenuWriteClient.tsx');
    expect(role).toContain("zt: form.zt ? 'true' : 'false'");
    expect(role).toContain("zt: role ? role.zt === '1' : true");
    expect(menuWrite).toContain("zt: form.zt ? 'true' : 'false'");
    expect(menuWrite).toContain("zt: pick('zt', 'Zt') === '1'");
  });

  it('semantics khác giữ riêng: noticeStu + locked không dùng ztLabel', () => {
    expect(noticeStuLabel(0)).toBe('Chưa gửi');
    expect(noticeStuLabel(1)).toBe('Đã gửi');
    expect(noticeStuLabel(2)).toBe('Đã đọc');
    const notice = read('src/app/quan-tri/thong-bao/NoticeClient.tsx');
    expect(notice).toContain('noticeStuLabel(r.noticeStu)');
    expect(notice).not.toContain('ztLabel');
    const users = read('src/app/quan-tri/nguoi-dung/SysUserClient.tsx');
    expect(users).toContain("r.locked ? 'Đã khóa' : 'Không'");
  });
});
