import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { menuTargetLabel, ztLabel } from '@/lib/menu-admin';
import { noticeStuLabel } from '@/lib/sso-admin-shared';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/**
 * dot-1380 — rà nhãn thô còn lại web-sso (sau dot-1119/1333/1334):
 * cột "Cách mở" hiện enum kỹ thuật, zt="0" hiện thô "0",
 * noticeStu lạ hiện số thô. Nhãn Cách mở đối chiếu select Target
 * view gốc SSO SysManage/SysModule/Form.cshtml.
 */
describe('dot-1380 menuTargetLabel — nhãn Cách mở tiếng Việt', () => {
  it('6 giá trị enum gốc → nhãn gốc, không còn expand/iframe/open/blank/subpage/toplocation', () => {
    expect(menuTargetLabel('expand')).toBe('Không có trang');
    expect(menuTargetLabel('iframe')).toBe('Trang khung');
    expect(menuTargetLabel('open')).toBe('Trang bật lên');
    expect(menuTargetLabel('blank')).toBe('Cửa sổ mới');
    expect(menuTargetLabel('subpage')).toBe('Trang con');
    expect(menuTargetLabel('toplocation')).toBe('Cửa sổ hiện tại');
  });

  it('rỗng → —; giá trị lạ giữ mã trong ngoặc, không bịa nhãn', () => {
    expect(menuTargetLabel(null)).toBe('—');
    expect(menuTargetLabel(undefined)).toBe('—');
    expect(menuTargetLabel('')).toBe('—');
    expect(menuTargetLabel('popup2')).toBe('Không rõ (popup2)');
  });

  it('cả 3 cột Cách mở dùng helper, không render target thô', () => {
    const admin = read('src/app/quan-tri/menu/MenuAdminClient.tsx');
    const sync = read('src/app/quan-tri/menu/dong-bo/MenuSyncClient.tsx');
    expect(admin.match(/menuTargetLabel\(r\.target\)/g)).toHaveLength(2);
    expect(sync.match(/menuTargetLabel\(r\.target\)/g)).toHaveLength(1);
    expect(admin).not.toContain("r.target ?? '—'");
    expect(sync).not.toContain("r.target ?? '—'");
  });
});

describe('dot-1380 ztLabel — trạng thái không hiện "0" thô', () => {
  it('1 → Đang hoạt động (dot-1388 thống nhất), 0 → Ngừng, rỗng → —, lạ giữ mã', () => {
    expect(ztLabel('1')).toBe('Đang hoạt động');
    expect(ztLabel('0')).toBe('Ngừng');
    expect(ztLabel(null)).toBe('—');
    expect(ztLabel(undefined)).toBe('—');
    expect(ztLabel('')).toBe('—');
    expect(ztLabel('2')).toBe('Không rõ (2)');
  });

  it('lưới menu + người dùng dùng ztLabel, không fallback zt thô', () => {
    const admin = read('src/app/quan-tri/menu/MenuAdminClient.tsx');
    const users = read('src/app/quan-tri/nguoi-dung/SysUserClient.tsx');
    expect(admin).toContain('ztLabel(r.zt)');
    expect(users).toContain('ztLabel(r.zt)');
    expect(admin).not.toContain('r.zt ??');
    // Menu cha không tra được tên → '—' như tab cây, không hiện parentId thô
    expect(admin).not.toContain('r.parentId ? r.parentId');
    expect(users).not.toContain('r.zt ??');
  });
});

describe('dot-1380 noticeStuLabel — giá trị lạ không hiện số thô', () => {
  it('giữ 0/1/2/9/null, lạ → Không rõ (mã)', () => {
    expect(noticeStuLabel(0)).toBe('Chưa gửi');
    expect(noticeStuLabel(1)).toBe('Đã gửi');
    expect(noticeStuLabel(2)).toBe('Đã đọc');
    expect(noticeStuLabel(9)).toBe('Chờ xử lý');
    expect(noticeStuLabel(null)).toBe('—');
    expect(noticeStuLabel(7)).toBe('Không rõ (7)');
  });
});
