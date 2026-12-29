import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3354 (vòng 2 slice 6/6 web-base-web, base V2.2 49f00e99f):
 * guard tài liệu, chỉ docs/tests, không sửa UI.
 * - Ma trận: delta thật vòng 1 đã merge (dot-3347 đóng 3 PARTIAL)
 *   PASS 109 / PARTIAL 2 / MISSING 1 / BLOCKED 19 = 131; delta
 *   vòng 2 chỉ ghi dự kiến có điều kiện, không tự cộng PASS cho
 *   slice song song chưa merge/chưa live-check.
 * - Tiếng Việt có dấu + CJK 0 trong docs/*.md và README (mã nguồn
 *   đã có guard dot-3345); âm tiết hợp lệ không dấu trong tài
 *   liệu (ma trong "ma trận", so trong "so sánh/so với", huy
 *   trong "huy hiệu") nằm trong allowlist có lý do.
 * - Token ocean xanh biển + trắng (dot-3344) còn nguyên, không
 *   còn hex teal cũ trong globals.css.
 * - Số liệu kiểm thử/triển khai khớp chéo: file unit tối thiểu
 *   theo ảnh chụp dot-3354, cổng 3538 khớp package.json, README
 *   và bảng cổng deploy.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
const deployReadme = readFileSync(join(root, '../../deploy/README.md'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long xet nghiem ngoai'
  ).split(' '),
);

// Âm tiết viết đúng không dấu trong tài liệu hiện tại.
const DOC_ALLOWLIST: Array<{ token: string; reason: string }> = [
  { token: 'ma', reason: '"ma trận" viết không dấu là đúng chính tả' },
  { token: 'so', reason: '"so sánh/so với" viết không dấu là đúng chính tả' },
  { token: 'huy', reason: '"huy hiệu" viết không dấu là đúng chính tả' },
];

function cleanDoc(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ');
}

function bareTokensIn(text: string): string[] {
  const words = cleanDoc(text).match(/[\p{L}]+/gu) ?? [];
  const out = new Set<string>();
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.add(w.toLowerCase());
    }
  }
  return [...out].sort();
}

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('dot-3354 guard tài liệu web-base-web', () => {
  it('ma trận ghi delta thật vòng 1: 109/2/1/19, 3 mục dot-3347 đã PASS', () => {
    const rows = [
      ...matrix.matchAll(
        /^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm,
      ),
    ];
    expect(rows).toHaveLength(131);
    const count = (s: string) => rows.filter((r) => r[4] === s).length;
    expect(count('PASS')).toBe(109);
    expect(count('PARTIAL')).toBe(2);
    expect(count('MISSING')).toBe(1);
    expect(count('BLOCKED')).toBe(19);
    expect(matrix).toContain(
      'PASS 109 + PARTIAL 2 + MISSING 1 + BLOCKED 19 = 131',
    );
    const byKey = new Map(rows.map((r) => [`${r[2]}/${r[3]}`, r[4]]));
    for (const key of [
      'Organize/GetAuthOrganizeList',
      'Application/Organizes',
      'Application/UpdateAuthOrganizeList',
    ]) {
      expect(byKey.get(key), key).toBe('PASS');
    }
    expect(byKey.get('Login/ReturnSSOHome')).toBe('PARTIAL');
    expect(byKey.get('Organize/GetGridJson')).toBe('PARTIAL');
    expect(byKey.get('Login/GetUALoginAddres')).toBe('MISSING');
    expect(readme).toContain('PASS 109 / PARTIAL 2 / MISSING 1 / BLOCKED 19');
  });

  it('delta vòng 2 chỉ là dự kiến có điều kiện, chưa tự cộng PASS', () => {
    expect(matrix).toContain('Delta dự kiến vòng 2 (chưa tính vào trạng thái trên)');
    expect(matrix).toContain('không tự cộng PASS');
    expect(matrix).toContain('PASS 113 / PARTIAL 0 / MISSING 0 / BLOCKED 18');
    expect(matrix).toContain('vẫn cần user ký loại 18 mục chết/hard-ban');
    // Bảng trạng thái hiện tại không được nhảy trước lên 113.
    expect(matrix).not.toContain('| PASS | 113 |');
  });

  it('tài liệu tiếng Việt có dấu, CJK 0, allowlist không stale', () => {
    // Scanner tự chứng minh bắt mẫu sai và bỏ qua mẫu đúng.
    expect(bareTokensIn('Thong bao khong duoc de trong')).toContain('khong');
    expect(bareTokensIn('Thông báo mới, bệnh nhân đã được khám')).toEqual([]);
    expect(bareTokensIn('Ma trận so sánh, huy hiệu')).toEqual([
      'huy',
      'ma',
      'so',
    ]);

    const docFiles = readdirSync(join(root, 'docs'))
      .filter((f) => f.endsWith('.md'))
      .map((f) => `docs/${f}`);
    expect(docFiles.length).toBeGreaterThanOrEqual(2);
    const seenBare = new Set<string>();
    for (const rel of [...docFiles, 'README.md']) {
      const text = readFileSync(join(root, rel), 'utf8');
      expect(CJK.test(text), `${rel} còn ký tự CJK`).toBe(false);
      const bad = bareTokensIn(text).filter(
        (t) => !DOC_ALLOWLIST.some((a) => a.token === t),
      );
      expect(bad, `${rel} thiếu dấu: ${bad.join(', ')}`).toEqual([]);
      for (const t of bareTokensIn(text)) seenBare.add(t);
    }
    for (const a of DOC_ALLOWLIST) {
      expect(seenBare.has(a.token), `${a.token}: ${a.reason}`).toBe(true);
    }
  });

  it('token ocean xanh biển + trắng còn nguyên, không hex teal cũ', () => {
    const token = (name: string): string => {
      const m = css.match(new RegExp(`${name}:\\s*([^;]+);`));
      if (!m) throw new Error(`thiếu token ${name}`);
      return m[1].trim().toLowerCase();
    };
    expect(token('--his-ocean-deep')).toBe('#073b5c');
    expect(token('--his-ocean-header')).toBe('#0a4d73');
    expect(token('--his-ocean-primary')).toBe('#0a5c8c');
    expect(token('--his-ocean-accent')).toBe('#1283c3');
    expect(token('--his-ocean-bg')).toBe('#f4f9fc');
    expect(token('--his-surface')).toBe('#ffffff');
    expect(token('--his-focus')).toBe('#0a5c8c');
    for (const tealHex of ['#0f766e', '#115e59', '#134e4a', '#0d9488', '#14b8a6']) {
      expect(css.toLowerCase()).not.toContain(tealHex);
    }
    expect(matrix).toContain('ocean xanh biển');
    expect(readme).toContain('ocean');
  });

  it('số liệu kiểm thử và cổng triển khai khớp chéo', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((f) =>
      f.endsWith('.test.ts'),
    );
    // Ảnh chụp dot-3354 là 163; slice song song thêm file thì tăng,
    // guard khóa mức tối thiểu thay vì số cứng để merge không đỏ oan.
    expect(unitFiles.length).toBeGreaterThanOrEqual(163);
    expect(matrix).toContain('163 file `tests/unit/*.test.ts` tại dot-3354');
    const e2e = readdirSync(join(root, 'tests/e2e'));
    expect(e2e.filter((f) => f.endsWith('.spec.ts'))).toHaveLength(4);
    expect(e2e.filter((f) => f.endsWith('.setup.ts'))).toHaveLength(3);

    expect(pkg.scripts.dev).toContain('--port 3538');
    expect(pkg.scripts.start).toContain('--port 3538');
    expect(readme).toContain('**3538**');
    expect(deployReadme).toContain('web-base-web | 3538');
    expect(matrix).toContain('cổng Next.js của web-base-web là 3538');
  });
});
