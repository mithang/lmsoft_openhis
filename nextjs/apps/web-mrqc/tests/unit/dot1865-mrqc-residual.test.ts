import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1865 MRQC residual (stacked dot-1860 tip 6a9c66800; base V2.2
 * 544f734ca) — đóng fix-forward BẮT BUỘC của verify dot-1860
 * CONDITIONAL: còn 2 helper hiển thị pattern cũ ngoài diff dot-1860,
 * `app/nguoi-dung/UsersClient.tsx` text() và
 * `app/nguoi-dung/[account]/UserDetailClient.tsx` text() chỉ nhận
 * v === '' là trống, nên tên/khoa/mã toàn khoảng trắng (cột char đệm
 * hệ gốc) hiện ô trắng; zt toàn khoảng trắng ở chi tiết (và y hệt ở
 * danh sách) lọt thành `(Trạng thái   )`. Nay cả 2 helper kiểm
 * String(v).trim() === '' → '—', zt chỉ hiện hậu tố khi trim còn
 * nội dung (toàn khoảng trắng coi như vắng, như null trước đây),
 * tên khoa toàn khoảng trắng rơi về mã khoa ở cột Khoa + nhãn option
 * dropdown lọc khoa, mã khoa toàn khoảng trắng không thành option
 * trắng. Giá trị thật giữ nguyên văn kể cả đệm hai đầu, số 0 giữ
 * '0'. Không đụng ManageBrowse wording sweep, Sfzh/HealthCardNo,
 * yzlx default, health/sso-adopt/drug-usage, Shell/HO71, polling
 * badge.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

const users = read('app/nguoi-dung/UsersClient.tsx');
const detail = read('app/nguoi-dung/[account]/UserDetailClient.tsx');

// Mô phỏng đúng helper sau sửa để khóa hành vi.
function text(v: unknown): string {
  if (v === null || v === undefined || String(v).trim() === '') return '—';
  return String(v);
}

// Mô phỏng điều kiện hậu tố zt sau sửa.
function ztSuffix(zt: string | null | undefined): string {
  return zt?.trim()
    ? ` (${zt === '1' ? 'Đang dùng' : zt === '0' ? 'Ngừng dùng' : `Trạng thái ${zt}`})`
    : '';
}

describe('dot-1865: fix-forward verify dot-1860 — text() nguoi-dung + zt toàn khoảng trắng', () => {
  it('2 helper text() đều kiểm trim, hết nhánh chỉ rỗng tuyệt đối', () => {
    for (const [name, s] of [
      ['UsersClient', users],
      ['UserDetailClient', detail],
    ] as const) {
      expect(s, name).toContain("String(v).trim() === '' ? '—' : String(v)"); // dot-2049 guard object/bool
      expect(s, name).not.toContain("v === ''");
    }
  });

  it('zt inline cả danh sách + chi tiết chỉ hiện khi trim còn nội dung', () => {
    expect(users).toContain('{r.zt?.trim() ?');
    expect(detail).toContain('${row.zt?.trim() ?');
    expect(users).not.toContain("r.zt !== ''");
    expect(detail).not.toContain("row.zt !== ''");
  });

  it('tên khoa toàn khoảng trắng rơi về mã khoa (cột Khoa + option dropdown)', () => {
    expect(users).toContain('r.departmentName?.trim() ?');
    expect(detail).toContain('row.departmentName?.trim() ?');
    // dot-1897: option dropdown chuyển sang lib/department-options
    // (dedupe mã đã trim); tên trắng vẫn rơi về mã, mã trắng bị loại.
    expect(users).toContain('setDeptOptions(buildDepartmentOptions(collected))');
    const deptOpts = read('lib/department-options.ts');
    expect(deptOpts).toContain('const hasName = Boolean(row.departmentName?.trim())');
    expect(deptOpts).toContain('name: hasName ? (row.departmentName as string) : code');
    expect(deptOpts).toContain('const code = row.departmentCode?.trim()');
  });

  it('hành vi text(): trống/khoảng trắng → —, giá trị thật + số 0 giữ nguyên văn', () => {
    expect(text(null)).toBe('—');
    expect(text(undefined)).toBe('—');
    expect(text('')).toBe('—');
    expect(text('   ')).toBe('—');
    expect(text('\t\n')).toBe('—');
    expect(text('Nguyễn Văn A')).toBe('Nguyễn Văn A');
    expect(text(' ABC ')).toBe(' ABC ');
    expect(text(0)).toBe('0');
    expect(text('0')).toBe('0');
  });

  it('hành vi zt: toàn khoảng trắng/vắng → không hậu tố, mã thật giữ nguyên wording', () => {
    expect(ztSuffix(null)).toBe('');
    expect(ztSuffix(undefined)).toBe('');
    expect(ztSuffix('')).toBe('');
    expect(ztSuffix('   ')).toBe('');
    expect(ztSuffix('1')).toBe(' (Đang dùng)');
    expect(ztSuffix('0')).toBe(' (Ngừng dùng)');
    expect(ztSuffix('2')).toBe(' (Trạng thái 2)');
  });
});
