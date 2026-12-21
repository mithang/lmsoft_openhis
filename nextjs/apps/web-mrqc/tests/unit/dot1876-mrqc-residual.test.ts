import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildBllxTree } from '@/lib/bllx-tree';
import { summarizeHangMucTypes } from '@/lib/hang-muc';
import { filterByDepartmentCode } from '@/lib/users';
import type { BllxRecord, BlmbRecord } from '@/lib/manage-api';

/**
 * dot-1876 MRQC residual (stacked dot-1871 tip 1a3d62557; base V2.2
 * 544f734ca) — verify dot-1871 PASS tĩnh, không fix-forward bắt buộc;
 * ghi chú không chặn của verify (zt đệm hiện nguyên văn thay vì nhãn)
 * được làm kèm vì khớp scope trim residual. Việc thật ngoài carry:
 * 1) buildBllxTree ghép mẫu vào loại bằng Bllx exact không trim:
 *    loại '1   ' + mẫu '1' (hoặc ngược lại, cột char đệm) trượt ghép,
 *    mẫu rơi unmatched, số mẫu theo loại ở /hang-muc thành 0. Nay
 *    khóa ghép trim cả hai phía; mã toàn khoảng trắng → unmatched
 *    như mã vắng; bản ghi gốc/thứ tự giữ nguyên.
 * 2) filterByDepartmentCode trim phía giá trị lọc (BFF zod .trim())
 *    nhưng không trim mã khoa của dòng: option lọc khoa suy từ chính
 *    các dòng (departmentCode nguyên văn 'KS01   ') chọn đúng option
 *    đó vẫn lọc ra 0 dòng (lớp dot-1871). Nay trim cả hai phía.
 * 3) Nhãn zt so exact '1'/'0' ở SsoAdminGrids + Users/UserDetail:
 *    zt=' 1 ' (asStr dot-1871 giữ đệm theo thiết kế) hiện nguyên văn
 *    thay vì nhãn trạng thái. Nay trim trước khi so nhãn, mã lạ giữ
 *    nguyên văn, zt trắng/vắng giữ hành vi cũ.
 * Không đụng Sfzh, ManageBrowse wording, yzlx default,
 * health/sso-adopt/drug-usage, page.tsx/chon-co-so carry, polling
 * badge, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

function type(bllx: string | null): BllxRecord {
  return { Id: `t-${bllx}`, OrganizeId: 'org', Bllx: bllx, Bllxmc: `Loai ${bllx}`, ParentId: null, IsRoot: '1' };
}
function tpl(id: string, bllx: string | null): BlmbRecord {
  return { Id: id, OrganizeId: 'org', Mbbm: id, Mbmc: id, BllxId: null, Bllxmc: null, Mblj: '', Bllx: bllx };
}

describe('dot-1876 buildBllxTree — mã loại đệm khoảng trắng vẫn ghép đúng mẫu', () => {
  it('loại đệm + mẫu chuẩn, loại chuẩn + mẫu đệm đều ghép; mã lạ/trắng unmatched', () => {
    const tree = buildBllxTree(
      [type('1   '), type('2'), type('   ')],
      [tpl('m1', '1'), tpl('m2', ' 2 '), tpl('m3', '1  '), tpl('m4', 'ZZ'), tpl('m5', '   '), tpl('m6', null)],
    );
    expect(tree.nodes.map((n) => n.templates.map((t) => t.Mbbm))).toEqual([
      ['m1', 'm3'],
      ['m2'],
      [],
    ]);
    expect(tree.unmatched.map((t) => t.Mbbm)).toEqual(['m4', 'm5', 'm6']);
    expect(tree.counts).toEqual({ types: 3, templates: 6 });
    // Bản ghi gốc giữ nguyên văn kể cả đệm, chỉ khóa ghép được trim.
    expect(tree.nodes[0].type.Bllx).toBe('1   ');
    expect(tree.nodes[1].templates[0].Bllx).toBe(' 2 ');
  });

  it('summarizeHangMucTypes: số mẫu theo loại không còn 0 vì đệm mã', () => {
    const s = summarizeHangMucTypes([type('1   '), type('2')], [tpl('m1', '1'), tpl('m2', '2 ')]);
    expect(s.types.map((t) => t.templateCount)).toEqual([1, 1]);
    expect(s.unmatchedTemplates).toBe(0);
  });
});

describe('dot-1876 filterByDepartmentCode — mã khoa dòng đệm vẫn khớp option đã trim', () => {
  const rows = [
    { account: 'a', departmentCode: 'KS01   ' },
    { account: 'b', departmentCode: ' ks01' },
    { account: 'c', departmentCode: 'KS04' },
    { account: 'd', departmentCode: '   ' },
    { account: 'e', departmentCode: null },
  ];

  it('lọc KS01 giữ cả dòng đệm hai đầu, vẫn không phân biệt hoa/thường', () => {
    expect(filterByDepartmentCode(rows, 'KS01').map((r) => r.account)).toEqual(['a', 'b']);
    expect(filterByDepartmentCode(rows, ' ks04 ').map((r) => r.account)).toEqual(['c']);
  });

  it('mã khác thật/trắng/null vẫn bị loại; giá trị lọc trắng = không lọc như cũ', () => {
    expect(filterByDepartmentCode(rows, 'KS99')).toEqual([]);
    expect(filterByDepartmentCode(rows, '   ')).toHaveLength(5);
    expect(filterByDepartmentCode(rows, '')).toHaveLength(5);
  });
});

// Mô phỏng đúng biểu thức nhãn zt sau sửa để khóa hành vi.
function roleZtLabel(zt: string | null): string {
  const text = (v: string | null) => (v === null || String(v).trim() === '' ? '—' : String(v));
  return zt?.trim() === '1' ? 'Đang hoạt động' : zt?.trim() === '0' ? 'Ngừng' : text(zt);
}
function userZtSuffix(zt: string | null | undefined): string {
  return zt?.trim()
    ? ` (${zt.trim() === '1' ? 'Đang dùng' : zt.trim() === '0' ? 'Ngừng dùng' : `Trạng thái ${zt}`})`
    : '';
}

describe('dot-1876 nhãn zt đệm khoảng trắng (ghi chú verify dot-1871)', () => {
  it('zt đệm ra đúng nhãn; mã lạ giữ nguyên văn; trắng/vắng giữ hành vi cũ', () => {
    expect(roleZtLabel(' 1 ')).toBe('Đang hoạt động');
    expect(roleZtLabel('0  ')).toBe('Ngừng');
    expect(roleZtLabel(' 2 ')).toBe(' 2 ');
    expect(roleZtLabel('   ')).toBe('—');
    expect(roleZtLabel(null)).toBe('—');
    expect(userZtSuffix(' 1 ')).toBe(' (Đang dùng)');
    expect(userZtSuffix('0 ')).toBe(' (Ngừng dùng)');
    expect(userZtSuffix(' 2 ')).toBe(' (Trạng thái  2 )');
    expect(userZtSuffix('   ')).toBe('');
    expect(userZtSuffix(null)).toBe('');
  });

  it('khóa literal 3 chỗ sửa, hết so exact zt nhãn ngoài page.tsx carry', () => {
    const grids = read('components/SsoAdminGrids.tsx');
    const users = read('app/nguoi-dung/UsersClient.tsx');
    const detail = read('app/nguoi-dung/[account]/UserDetailClient.tsx');
    // dot-2146: needle cu stale — production chat hon bang typeof
    // string (zt runtime so/object/mang khong vo .trim, lui text()).
    expect(grids).toContain(
      "typeof r.zt === 'string' && r.zt.trim() === '1' ? 'Đang hoạt động' : typeof r.zt === 'string' && r.zt.trim() === '0' ? 'Ngừng' : text(r.zt)",
    );
    expect(users).toContain("r.zt.trim() === '1' ? 'Đang dùng' : r.zt.trim() === '0'");
    expect(detail).toContain("row.zt.trim() === '1' ? 'Đang dùng' : row.zt.trim() === '0'");
    for (const s of [grids, users, detail]) {
      expect(s).not.toContain("zt === '1'");
      expect(s).not.toContain("zt === '0'");
    }
    expect(read('lib/bllx-tree.ts')).toContain("const codeOf = (v: string | null | undefined): string => (v ?? '').trim();");
    expect(read('lib/users.ts')).toContain('r.departmentCode.trim().toLowerCase() === want');
  });
});
