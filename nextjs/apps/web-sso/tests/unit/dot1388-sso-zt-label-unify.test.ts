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
 * dot-1396 (residual verify dot-1388): quét nhãn trạng thái hard-code MỌI
 * dạng — JSX text trần (>Ngừng<), string ('…', "…") và template (`…`) —
 * bằng substring trần, không chỉ dạng 'Ngừng' như dot-1388. Allowlist khóa
 * đúng số lần xuất hiện ở đúng file của từng semantics; thêm một chỗ
 * hard-code nữa (kể cả trong file được phép) là đỏ. Chữ trong comment bị
 * stripComments loại trước khi đếm; prose thường (vd "đang hoạt động"
 * trong câu chú thích AppsClient) không phải nhãn nên không quét.
 */
const STATUS_LABEL_ALLOWLIST: Record<string, Record<string, number>> = {
  // zt: chỉ helper ztLabel định nghĩa cặp nhãn; "Đang dùng" đã bỏ hẳn.
  'Đang hoạt động': { 'src/lib/menu-admin.ts': 1 },
  'Ngừng': { 'src/lib/menu-admin.ts': 1 },
  'Đang dùng': {},
  // noticeStu: chỉ helper noticeStuLabel; ngoại lệ tab "Đã gửi" ở
  // NoticeClient là hướng thư msgtype=2 (cặp với "Đã nhận"), khác mã
  // noticeStu=1 nên không ép qua helper, chỉ khóa đúng 1 lần.
  'Chưa gửi': { 'src/lib/sso-admin-shared.ts': 1 },
  'Đã gửi': {
    'src/lib/sso-admin-shared.ts': 1,
    'src/app/quan-tri/thong-bao/NoticeClient.tsx': 1,
  },
  'Đã đọc': { 'src/lib/sso-admin-shared.ts': 1 },
  'Chờ xử lý': { 'src/lib/sso-admin-shared.ts': 1 },
  // locked: một bề mặt duy nhất ở lưới người dùng.
  'Đã khóa': { 'src/app/quan-tri/nguoi-dung/SysUserClient.tsx': 1 },
  // kết nối/probe: trang chủ + route probe + câu chặn tích hợp.
  'Kết nối được': {
    'src/app/page.tsx': 1,
    'src/app/api/connection-status/route.ts': 1,
  },
  'Chưa kết nối được': { 'src/app/page.tsx': 2, 'src/lib/blocked.ts': 1 },
  'đang chạy': { 'src/app/page.tsx': 2 },
  'không phản hồi': { 'src/app/page.tsx': 2 },
  'chưa kiểm tra': { 'src/app/page.tsx': 2 },
  // đồng bộ menu: một bề mặt (nhãn lưới + câu kết quả đồng bộ).
  'Đã đồng bộ': { 'src/app/quan-tri/menu/dong-bo/MenuSyncClient.tsx': 2 },
  'Chưa đồng bộ': { 'src/app/quan-tri/menu/dong-bo/MenuSyncClient.tsx': 1 },
  // kết quả nhật ký: một bề mặt ở lưới SysLog.
  'Thành công': { 'src/app/quan-tri/nhat-ky/SysLogClient.tsx': 1 },
  'Thất bại': { 'src/app/quan-tri/nhat-ky/SysLogClient.tsx': 1 },
};

function hardCodedLabelViolations(files: Array<[string, string]>): string[] {
  const violations: string[] = [];
  for (const [file, raw] of files) {
    const code = stripComments(raw);
    for (const [label, allowed] of Object.entries(STATUS_LABEL_ALLOWLIST)) {
      const count = code.split(label).length - 1;
      const max = allowed[file] ?? 0;
      if (count > max) {
        violations.push(`${file}: "${label}" x${count} (cho phép x${max})`);
      }
    }
  }
  return violations;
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

  it('không hard-code nhãn trạng thái mọi dạng ngoài helper/allowlist khóa số lượng', () => {
    const violations = hardCodedLabelViolations(
      srcFiles('src').map((file) => [file, read(file)] as [string, string]),
    );
    expect(violations).toEqual([]);
    // Helper là nơi duy nhất định nghĩa cặp nhãn zt.
    const helper = stripComments(read('src/lib/menu-admin.ts'));
    expect(helper.match(/'Đang hoạt động'/g)).toHaveLength(1);
    expect(helper.match(/'Ngừng'/g)).toHaveLength(1);
  });

  it('quét bắt JSX trần/string/template và vượt khóa số lượng (dot-1396)', () => {
    const mutations: Array<[string, string]> = [
      ['src/app/x.tsx', '<span>Ngừng</span>'],
      ['src/app/x.tsx', '<span>Đang hoạt động</span>'],
      ['src/app/x.tsx', 'const s = "Ngừng";'],
      ['src/app/x.tsx', 'const s = `Ngừng`;'],
      ['src/app/x.tsx', "{'Ngừng'}"],
      ['src/app/x.tsx', '<span>Đã gửi</span>'],
      // Thêm lần thứ hai ngay trong file được phép cũng đỏ.
      ['src/app/quan-tri/nguoi-dung/SysUserClient.tsx', "'Đã khóa' 'Đã khóa'"],
    ];
    for (const mutation of mutations) {
      expect(
        hardCodedLabelViolations([mutation]),
        `${mutation[1]} phải bị quét bắt`,
      ).toHaveLength(1);
    }
    // Đúng allowlist và chữ trong comment thì không tính.
    expect(
      hardCodedLabelViolations([
        ['src/lib/menu-admin.ts', "return 'Ngừng'; // Ngừng\n/* Đang hoạt động */"],
      ]),
    ).toEqual([]);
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
